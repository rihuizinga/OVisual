import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { meldGekocht } from '@/lib/winkel/scherm';
import type { Tas } from '@/lib/winkel/tas';
import type { Klank } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar, Hindernis, Plaats, Stand } from '../../../../wereld/typen';
import { IK } from '../../../../winkel/bouwWinkel';
import { maakKraam } from '../../../../winkel/kraam/kraam';
import { marktHindernissen } from '../hindernissen';
import { BEREIK_KM } from '../klinkt';
import { NOORDKANT } from '../terras/maten';
import { teKoop } from './aanbod';
import { zetAanreiken } from './aanreiken';
import { isMarkt, type Soort } from './maten';
import { TAFELRAND_M, ver, verkoopplekken, type Verkoopplek } from './verkoopplekken';

/** Zo dichtbij kun je aan een kraam iets kopen, en verder weg ruimen we hem op. */
const [BIJ_M, WEG_M] = [6, 8];
const KLOK_MS = 1000;
/** Lager kijkt de camera eroverheen, zoals bij een terras. */
const HOOG_M = 1.4;
const NAAM: Readonly<Record<Soort, string>> = { groente: 'Fruitkraam', kaas: 'Kaaskraam', brood: 'Broodkraam', stof: 'Kledingkraam' };
export const MARKT_SLUIT = 'De markt is afgelopen. De kooplui pakken in.';

interface Opzet {
  tas: Tas;
  /** Haalt een bonnetje uit je tas in je hand, als die vrij is. */
  neemAfval: () => void;
  bijMelding: (tekst: string) => void;
  bijKlank?: (klank: Klank, plek: Plaats) => void;
}

/** Waar de klant staat: het midden van de tafel, met het gezicht naar de verkoper. */
export function toonbankVan({ x, z, hoek }: Verkoopplek): Stand {
  return { x: x + Math.sin(hoek) * TAFELRAND_M, y: 0, z: z - Math.cos(hoek) * TAFELRAND_M, hoek: hoek + Math.PI };
}

const zetKraam = (plek: Verkoopplek, { tas, neemAfval, bijMelding, bijKlank }: Opzet) => maakKraam({
  id: `kraam-${plek.nummer}`, naam: NAAM[plek.soort], plek: toonbankVan(plek), waren: teKoop(plek.soort),
  tasruimte: tas.ruimte, bijMelding,
  bijGekocht(wie, producten, bon) {
    if (wie !== IK) return;
    tas.stop(...producten);
    bijMelding(meldGekocht(producten, bon));
  },
  bijBonnetje(wie) {
    if (wie !== IK) return;
    tas.houdAfval('bonnetje');
    neemAfval();
  },
  ...(bijKlank && { bijKlank: (klank) => bijKlank(klank, toonbankVan(plek)) }),
});

/** Kopen op de weekmarkt. Alleen de kramen vlak bij jou doen mee. Na sluitingstijd zegt een lege kraam dat hij dicht is. */
export function maakMarktkopen(opzet: Opzet) {
  const kramen = new Map<number, ReturnType<typeof maakKraam>>();
  let waar: { midden: Coordinaat; plekken: Verkoopplek[]; hoog: Hindernis[] } | null = null;
  // Kwam je aan zonder markt, dan staan er ook later geen kramen; en kramen die er staan, blijven tot je weggaat.
  let aankomst: number | null = null;
  let [marktdag, open, gekeken] = [false, false, -Infinity];

  function haalWeg(nummer: number) {
    kramen.get(nummer)?.opruimen();
    kramen.delete(nummer);
  }
  function opruimen() {
    [...kramen.keys()].forEach(haalWeg);
    zetAanreiken(null);
  }
  function kijkOpDeKlok(nu: number) {
    if (Math.abs(nu - gekeken) < KLOK_MS) return;
    const was = open;
    aankomst ??= nu;
    marktdag = isMarkt(aankomst);
    [gekeken, open] = [nu, marktdag && isMarkt(nu)];
    for (const kraam of was === open ? [] : kramen.values()) kraam.zetOpen(open);
    if (was && !open && kramen.size > 0) opzet.bijMelding(MARKT_SLUIT);
  }
  function zetNeer(midden: Coordinaat) {
    if (waar?.midden === midden) return;
    opruimen();
    const plekken = afstandKm(NOORDKANT.PLEK, midden) > BEREIK_KM ? [] : verkoopplekken(midden);
    const hoog = marktHindernissen(midden, aankomst!).filter(({ tot }) => tot >= HOOG_M);
    waar = { midden, plekken: plekken.filter(({ soort }) => teKoop(soort).length > 0), hoog };
  }
  return {
    opruimen,
    /** `midden` is het nulpunt van de wereld, `ik` waar de speler staat. Mag elk beeld. */
    ververs(midden: Coordinaat, ik: Plaats, sec: number, nu = Date.now()) {
      kijkOpDeKlok(nu);
      zetNeer(midden);
      if (!marktdag) return;
      for (const plek of waar!.plekken) {
        const afstand = Math.hypot(ver(plek, ik), ik.y);
        if (afstand > WEG_M) haalWeg(plek.nummer);
        else if (afstand < BIJ_M && !kramen.has(plek.nummer)) {
          const kraam = zetKraam(plek, opzet);
          kraam.zetOpen(open);
          kramen.set(plek.nummer, kraam);
        }
      }
      let reikt: number | null = null;
      for (const [nummer, kraam] of kramen) {
        kraam.ververs(ik, sec);
        if (kraam.pakt() ?? kraam.geeft()) reikt = nummer;
      }
      zetAanreiken(reikt);
    },
    /** Waar de camera niet doorheen mag: de kramen, het standbeeld en het orgel. */
    hindernissen: (): readonly Hindernis[] => waar?.hoog ?? [],
    bedienbaar: (): Bedienbaar[] =>
      [...kramen.values()].flatMap(({ bedienbaar }) => bedienbaar.map((ding) => ({ ...ding, samen: 'kraam', laag: true }))),
  };
}
