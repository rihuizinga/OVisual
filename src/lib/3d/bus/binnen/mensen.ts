import { maakToeval } from '@/lib/rekenen/toeval';
import { PALETTEN, kiesAccessoires } from '../../personage/outfit';
import { maakPersonages, type Personages } from '../../personage/personages';
import type { Uiterlijk } from '../../personage/uiterlijk';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import { schatReizigers, MEESTE as VOLSTE } from '../../reizigers/bezetting';
import { garderobe } from '../../trein/reizigers/garderobe';
import { kiesZitters, type Zitter } from '../../trein/reizigers/kiesZitters';
import { zitgedrag } from '../../trein/reizigers/zitgedrag';
import type { Houding, Plaats } from '../../wereld/typen';
import type { Voertuigsoort } from '../soort/typen';
import { hoekIn, naarWereld, type Rijstand } from './ligging';

/** Zoveel medereizigers tekenen we hooguit, en alleen in de dichtstbijzijnde bus. */
const MEDEREIZIGERS = 6;
const ZICHT_M = 45;
/** De zitting ligt zo hoog boven de voeten. */
const ZIT_M = 0.44;
const WEG: Houding = { x: 0, y: -500, z: 0, hoek: 0, gebaar: 'zitten', snelheid: 0 };

/** De stoelen zoals de trein ze telt: van voor naar achter, en opzij gezien met je gezicht naar achter. */
const plekkenIn = ({ stoelen }: Voertuigsoort) => stoelen.map(({ x, z, vloer, terug }) => ({
  langs: z, opzij: -x, hoogte: vloer, kijk: [terug ? 1 : -1, 0] as [number, number], klasse: 2 as const,
}));

/** Wie er al in deze bus zitten. Een schatting naar uur en dag; dezelfde rit heeft steeds dezelfde mensen. */
export function zittersIn(rit: string, nu: number, soort: Voertuigsoort): Zitter[] {
  const zaad = [...rit].reduce((som, teken) => (som * 31 + teken.charCodeAt(0)) % 100_003, 7);
  return kiesZitters(plekkenIn(soort), schatReizigers(nu, []) / VOLSTE, maakToeval(zaad)).slice(0, MEDEREIZIGERS);
}

/** Een chauffeur in een donkere jas; eigen ontwerp, het echte uniform kennen we niet. */
function chauffeurUiterlijk(): Uiterlijk {
  const toeval = maakToeval(61);
  const mens = willekeurigUiterlijk(toeval, { feest: null, leeftijd: 'volwassen' });
  const { bril } = kiesAccessoires(toeval, mens.lijf, { koud: false }, PALETTEN[0]!);
  return {
    ...mens,
    kleding: {
      ...mens.kleding, boven: { soort: 'overhemd', kleur: '#e9edf3', patroon: 'effen' }, jas: { soort: 'geen', kleur: '#20242c' },
    },
    accessoires: {
      ...mens.accessoires, bril, koffer: null, hoed: { soort: 'geen', kleur: '#20242c' }, tas: { ...mens.accessoires.tas, soort: 'geen' },
    },
  };
}

export interface Bezetting {
  stand: Rijstand;
  soort: Voertuigsoort;
  zitters: readonly Zitter[];
}

const isKoud = (nu: number) => [10, 11, 0, 1, 2].includes(new Date(nu).getUTCMonth());

/** De chauffeur en de medereizigers van de bus die het dichtst bij je is. Alle bussen delen deze paar figuren. */
export function maakBusmensen(nu: number) {
  const kast = garderobe(isKoud(nu));
  let figuren: Personages | null = null;
  let [van, tijd]: [Bezetting | null, number] = [null, 0];

  function maak(): Personages {
    const nieuw = maakPersonages([chauffeurUiterlijk(), ...kast.kleren.slice(0, MEDEREIZIGERS)], { zuinig: true });
    for (const deel of nieuw.groep.children) deel.raycast = () => {};
    return nieuw;
  }
  function zet(wie: Personages, bus: Bezetting, sec: number) {
    const op = (x: number, y: number, z: number) => naarWereld(bus.stand, { x, y, z });
    const { x, z, zit } = bus.soort.bestuurder;
    wie.zet(0, { ...op(x, zit - ZIT_M, z - 0.07), hoek: bus.stand.hoek, gebaar: 'zitten', zit: true, snelheid: 0 }, sec);
    for (let i = 0; i < MEDEREIZIGERS; i++) {
      const zitter = bus.zitters[i];
      if (!zitter) {
        wie.zet(i + 1, WEG, sec);
        continue;
      }
      const { gebaar, kijkt } = zitgedrag(zitter, tijd);
      // Kijkt hij naar achteren, dan is alles andersom.
      const voor = zitter.kijk[0] < 0 ? 1 : -1;
      const blik = kijkt === 'raam' ? Math.sign(-zitter.opzij) * voor * 1.1 : 0;
      const hoek = hoekIn(bus.stand, zitter.langs) + (voor < 0 ? Math.PI : 0);
      wie.zet(i + 1, { ...op(-zitter.opzij, zitter.hoogte, zitter.langs - 0.07 * voor), hoek, gebaar, zit: true, snelheid: 0, blik }, sec);
    }
  }
  return {
    /** Kleren maken, één stuk per keer. True als iedereen klaarstaat. */
    bereid: () => kast.maakVerder(),
    /** `bus` is de dichtstbijzijnde bus, of null. Geeft de groep de eerste keer dat er iemand te zien is. */
    ververs(sec: number, bus: Bezetting | null, oog: Plaats): Personages['groep'] | null {
      const dichtbij = bus && Math.hypot(bus.stand.x - oog.x, bus.stand.z - oog.z) < ZICHT_M ? bus : null;
      if (figuren) figuren.groep.visible = dichtbij !== null;
      if (!dichtbij || !kast.maakVerder()) return null;
      const nieuw = !figuren;
      figuren ??= maak();
      tijd += sec;
      zet(figuren, dichtbij, van?.zitters === dichtbij.zitters ? sec : 0);
      van = dichtbij;
      figuren.klaar(oog as Parameters<Personages['klaar']>[0]);
      return nieuw ? figuren.groep : null;
    },
    opruimen: () => figuren?.opruimen(),
  };
}
