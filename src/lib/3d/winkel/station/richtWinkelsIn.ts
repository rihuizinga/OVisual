import * as THREE from 'three';
import { maakOpeten } from '@/lib/winkel/opeten';
import { maakEigenTas } from '@/lib/winkel/tasopslag';
import type { Tas } from '@/lib/winkel/tas';
import type { Omstander } from '../../navigatie';
import { maakPersonages } from '../../personage/personages';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import type { Stationswereld, Stationswinkel } from '../../station/typen';
import type { Afval } from '../../wereld/afval/afval';
import type { Bedienbaar, Navigatie, Plaats } from '../../wereld/typen';
import { IK } from '../bouwWinkel';
import type { Winkelmens } from '../mensen/winkelmensen';
import { maakHand } from './hand';
import { maakZaak, type Winkelnieuws, type Zaak } from './zaak';

/** Geef dit als `eigenInrichting` aan `bouwStationswereld`: deze panden blijven leeg voor `richtWinkelsIn`. */
export const isWerkendeWinkel = ({ soort }: Stationswinkel): boolean => soort !== null;

interface Opzet extends Winkelnieuws {
  station: Pick<Stationswereld, 'winkels' | 'plekken'>;
  /** Moet het station en de straat al kennen; de winkels komen er hier vanzelf bij. */
  navigatie: Navigatie;
  toeval: () => number;
  /** Waar de speler begint. */
  ik: Plaats;
  /** Dezelfde boekhouding als voor de rest van de wereld. */
  afval: Afval;
  /** Hoe druk het in de winkels is: 1 is gewoon, 0 is alleen personeel. */
  drukte?: number;
  /** Zonder opgave de eigen tas, die op dit toestel bewaard blijft. */
  tas?: Tas;
}

/** Dieper zie je alleen de perrons, en verder weg is een winkel een paar beeldpunten. */
const [DIEPST_Y, VERST_M] = [-6, 90];
/** Zo dichtbij kun je iets in een winkel gebruiken. */
const BIJ_M = 2;
/** Klanten verschijnen liever niet waar je bij staat. */
const UIT_ZICHT_M = 14;
const BINNEN_DE_DEUR_M = 2.5;
const NAAST_ELKAAR_M = 4;
const VER_WEG = { x: 0, y: -500, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 } as const;

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

/** Plekken in de hal waar klanten vandaan komen: net binnen een ingang, en boven aan de trappen. */
function zoekAanloop({ plekken, winkels }: Opzet['station'], navigatie: Navigatie): Plaats[] {
  const [eerste] = winkels.filter(isWerkendeWinkel);
  const deur = eerste && plekken.find(({ id }) => id === eerste.id);
  if (!deur) return [];
  return plekken
    .filter(({ soort, eind }) => soort === 'ingang' || ((soort === 'trap' || soort === 'roltrap') && eind === 'boven'))
    .map(({ x, y, z, hoek, soort }) =>
      soort === 'ingang' ? navigatie.stap({ x, y, z }, Math.sin(hoek) * BINNEN_DE_DEUR_M, -Math.cos(hoek) * BINNEN_DE_DEUR_M) : { x, y, z })
    // Trap en roltrap komen naast elkaar boven; één plek is genoeg.
    .filter((plek, i, alle) => !alle.slice(0, i).some((ander) => ver(ander, plek) < NAAST_ELKAAR_M))
    .filter((plek) => navigatie.route(plek, deur) !== null);
}

/** Tekent personeel en klanten van alle winkels samen. */
function maakMensenbeeld(zaken: readonly Zaak[], toeval: () => number) {
  const lijst = zaken.flatMap((zaak) => zaak.mensen.map((mens) => ({ zaak, mens })));
  const figuren = maakPersonages(lijst.map(() => willekeurigUiterlijk(toeval)));
  return {
    groep: figuren.groep,
    ververs(sec: number, oog: Plaats) {
      let iemand = false;
      lijst.forEach(({ zaak, mens }, i) => {
        const erbij = mens.aanwezig && zaak.leeft() && zaak.zichtbaar();
        iemand ||= erbij;
        figuren.zet(i, erbij ? mens.houding : VER_WEG, sec);
      });
      figuren.groep.visible = iemand;
      if (iemand) figuren.klaar(oog);
    },
    opruimen: figuren.opruimen,
  };
}

/** Zet alle winkels in een station die van binnen echt werken, met personeel, klanten en de echte openingstijden. */
export function richtWinkelsIn({ station, navigatie, toeval, ik: begin, afval, tas = maakEigenTas(), drukte = 1, ...nieuws }: Opzet) {
  let ik = begin;
  const opeten = maakOpeten({ tas, afval, wie: IK, plek: () => ik });
  const plekken = zoekAanloop(station, navigatie);
  const aanloop = (): Plaats | null => {
    const uitZicht = plekken.filter((plek) => ver(plek, ik) > UIT_ZICHT_M);
    return uitZicht[Math.floor(toeval() * uitZicht.length)] ?? null;
  };
  const zaken = station.winkels.filter(isWerkendeWinkel)
    .map((winkel) => maakZaak(winkel, { ...nieuws, navigatie, toeval, tas, afval, opeten, aanloop, drukte }));
  const vloeren = zaken.flatMap((zaak) => zaak.vloeren);
  const hindernissen = zaken.flatMap(({ binnen }) => binnen.hindernissen);
  const haalWeg = navigatie.voegToe({ vloeren, hindernissen });
  zaken.forEach((zaak) => zaak.begin());

  const mensen = maakMensenbeeld(zaken, toeval);
  const hand = maakHand(opeten, () => zaken.flatMap(({ binnen }) => binnen.staat.dingen(IK)).at(-1)?.product ?? null);
  const groep = new THREE.Group().add(...zaken.map(({ binnen }) => binnen.groep), mensen.groep);

  return {
    /** Hoort op nul te staan, naast `station.groep` en niet erin: die groep is gedraaid. */
    groep, vloeren, hindernissen, tas,
    zitplekken: zaken.flatMap(({ binnen }) => binnen.zitplekken),
    winkels: zaken.map(({ id, naam, open, binnen }) => ({ id, naam, open, plekken: binnen.plekken })),
    /** Wat je nu in de winkel om je heen kunt gebruiken. */
    bedienbaar: (): readonly Bedienbaar[] => zaken.find((zaak) => zaak.ver(ik) < BIJ_M)?.binnen.bedienbaar ?? [],
    /** Personeel en klanten die er nu zijn; ze worden hier al getekend. */
    mensen: (): readonly Winkelmens[] =>
      zaken.filter((zaak) => zaak.leeft() && zaak.zichtbaar()).flatMap((zaak) => zaak.mensen.filter(({ aanwezig }) => aanwezig)),
    /** Eten en drinken uit je tas; kan overal. */
    tashandelingen: opeten.handelingen,
    /** Roep dit aan nadat je iets in een andere prullenbak hebt gegooid: dan komt het volgende uit je tas. */
    neemAfval: opeten.neemAfval,
    /** Wat je in je hand hebt; geef het elk beeld aan `personages.houd`. */
    inHand: hand.ding,
    /** `oog` is de camera, voor hoeveel detail mensen krijgen. */
    ververs(sec: number, waar: Plaats, { oog = waar, anderen = [] }: { oog?: Plaats; anderen?: readonly Omstander[] } = {}) {
      ik = waar;
      const omstanders = [{ plek: ik, vx: 0, vz: 0 }, ...anderen];
      for (const zaak of zaken) {
        zaak.ververs(sec, ik, omstanders);
        zaak.binnen.groep.visible = zaak.zichtbaar() && ik.y > DIEPST_Y && zaak.ver(ik) < VERST_M;
      }
      mensen.ververs(sec, oog);
      hand.ververs(sec);
    },
    beweegt: () => zaken.some((zaak) => zaak.leeft()),
    opruimen() {
      haalWeg();
      groep.removeFromParent();
      for (const deel of [...zaken, mensen, hand]) deel.opruimen();
    },
  };
}

export type Stationswinkels = ReturnType<typeof richtWinkelsIn>;
