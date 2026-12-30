import type { Grond } from '../../../wegen/grond';
import type { Werk } from '../../navigatie/werk';
import type { Buitenspullen } from '../../omgeving/spullen/typen';
import type { Zoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Stationsplaats } from '../../wereld/plaats/stationsplaats';
import { werkGrondkaart, werkWaterkaart } from '../rijden/ondergrond';
import type { Geparkeerd } from '../typen';
import { werkGeparkeerd, zonderBotsing } from './parkeer';

/** Zoveel milliseconden per beeld werken we aan nieuwe auto's. */
const WERK_MS = 2;

/** Dingen op straat waar een auto niet tegenaan mag staan. */
const IN_DE_WEG = ['boom', 'lantaarn', 'paaltje', 'bank', 'fietsenrek', 'afvalbak', 'bloembak', 'brievenbus', 'container'] as const;

export interface Kaartopzet {
  station: Pick<Stationsplaats, 'code' | 'midden' | 'navigatie' | 'straat' | 'grond'>;
  /** Het station zelf, en gaten in de straat zoals trappen naar beneden. */
  dicht: readonly (readonly Punt[])[];
  /** Hier parkeert niemand; zelf rijden mag er wel. */
  busbanen: readonly (readonly Punt[])[];
  /** Waar bussen en trams rijden. */
  routes: readonly (readonly Punt[])[];
}

type Kaart = Pick<Grond, 'wegdelen' | 'terrein'>;

type Gelezen = (autos: Geparkeerd[], zoekers: Zoeker[], water: Zoeker[]) => Werk<void>;

/** Leest de kaart in kleine hapjes: waar auto's staan, waar je kunt rijden en waar water is. */
function maakKaartwerk({ station, dicht, busbanen, routes }: Kaartopzet, klaar: Gelezen) {
  const naar = maakProjectie(station.midden);
  let [kaart, dingen]: [Kaart | null, Punt[]] = [null, []];
  let werk: Werk<void> | null = null;
  function* bereid(nieuw: Kaart): Werk<void> {
    const alle = yield* werkGeparkeerd({ kaart: nieuw, naar, bezet: [...dicht, ...busbanen], routes, grond: station.grond });
    const zoekers = yield* werkGrondkaart(nieuw, naar);
    yield* klaar(zonderBotsing(alle, dingen), zoekers, yield* werkWaterkaart(nieuw, naar));
  }
  const begin = () => void (werk = kaart && bereid(kaart));
  const leesDingen = (spullen: Buitenspullen) => IN_DE_WEG.flatMap((soort) => spullen[soort] ?? []).map((plek) => naar(plek));
  return {
    /** Mag vaker: de kaart van het centrum komt later dan die van het station. */
    zetKaart(nieuw: Kaart, spullen?: Buitenspullen) {
      kaart = nieuw;
      if (spullen) dingen = leesDingen(spullen);
      begin();
    },
    /** Bomen en palen: daar staat geen auto tegenaan. */
    zetSpullen(spullen: Buitenspullen) {
      dingen = leesDingen(spullen);
      begin();
    },
    /** Even verder; geeft waar als alles klaar is. */
    doe(): boolean {
      const tot = performance.now() + WERK_MS;
      while (werk && performance.now() < tot) if (werk.next().done) werk = null;
      return werk === null;
    },
    stop: () => void (werk = null),
  };
}

/** Wat één kaart oplevert: auto's die er staan, en grond om op te rijden. */
interface Buurt { alle: readonly Geparkeerd[]; zoekers: readonly Zoeker[]; water: readonly Zoeker[] }
/** Een stuk stad verder van het station. */
export interface Wijk { grond: Kaart; spullen: Buitenspullen }
const LEEG: Buurt = { alle: [], zoekers: [], water: [] };


interface Klaar {
  /** Voordat de eerste auto's er staan. */
  bereid: (alle: readonly Geparkeerd[]) => Werk<void>;
  /** Alle auto's die er nu horen te staan. */
  vul: (alle: readonly Geparkeerd[]) => void;
  /** De kaart rond het station is gelezen. */
  bijKaart: () => void;
}

/** De kaart rond het station, en die van de wijken waar je nu bent. */
export function maakKaarten(opzet: Kaartopzet, { bereid, vul, bijKaart }: Klaar) {
  let thuis = LEEG;
  /** Per wijk; `null` als die nog gelezen moet worden. */
  let wijken = new Map<Wijk, Buurt | null>();
  let bezig: Wijk | null = null;
  let [zoekers, water]: (readonly Zoeker[])[] = [[], []];
  function meng() {
    const alles = [thuis, ...[...wijken.values()].filter((buurt) => buurt !== null)];
    zoekers = alles.flatMap((buurt) => buurt.zoekers);
    water = alles.flatMap((buurt) => buurt.water);
    vul(alles.flatMap(({ alle }) => alle));
  }
  const station = maakKaartwerk(opzet, function* klaar(alle, nieuw, nat) {
    yield* bereid(alle);
    thuis = { alle, zoekers: nieuw, water: nat };
    meng();
    bijKaart();
  });
  const lezer = maakKaartwerk(opzet, function* klaar(alle, nieuw, nat) {
    yield* bereid(alle);
    if (bezig && wijken.has(bezig)) wijken.set(bezig, { alle, zoekers: nieuw, water: nat });
    bezig = null;
    meng();
  });
  /** Eén wijk tegelijk, en elke wijk maar één keer. */
  function leesWijk() {
    if (bezig) return void lezer.doe();
    bezig = [...wijken].find(([, buurt]) => buurt === null)?.[0] ?? null;
    if (bezig) lezer.zetKaart(bezig.grond, bezig.spullen);
  }
  return {
    zoekers: () => zoekers!,
    water: () => water!,
    zetKaart: (kaart: Kaart) => station.zetKaart(kaart),
    zetSpullen: station.zetSpullen,
    /** De wijken om je heen; leeg als je weer bij het station bent. */
    zetWijken(nieuw: readonly Wijk[]) {
      wijken = new Map(nieuw.map((wijk) => [wijk, wijken.get(wijk) ?? null]));
      if (bezig && !wijken.has(bezig)) {
        lezer.stop();
        bezig = null;
      }
      meng();
    },
    /** Even verder; geeft waar als het station klaar is. Een wijk mag later, dan rijdt het verkeer gewoon door. */
    doe(): boolean {
      const klaar = station.doe();
      if (klaar) leesWijk();
      return klaar;
    },
    stop() {
      station.stop();
      lezer.stop();
    },
  };
}
