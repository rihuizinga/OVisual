import type { Punt } from '../../../spoor/spoorpad';

export type Gevelnaam = 'oost' | 'noord' | 'west' | 'zuid';

/** Stuk rechte gevel van hoek tot hoek, met de buitenkant links als je van `a` naar `b` kijkt. */
export interface Wand {
  gevel: Gevelnaam;
  a: Punt;
  b: Punt;
  /** Aantal vakken naast elkaar, en het nummer van het eerste. */
  vakken: number;
  begin: number;
  /** Eerste en laatste rij vakken. */
  rijen: readonly [number, number];
  /** Een top boven de gevel: `open` is alleen het raster, `dicht` heeft glas met een betegeld blok erachter. */
  top?: 'open' | 'dicht';
}

/** Betegelde stijl of regel: een doos met zijn lange kant langs `richting` of omhoog. */
export interface Balk {
  midden: readonly [x: number, y: number, z: number];
  richting: Punt;
  /** Langs de gevel, omhoog en naar binnen, in meters. */
  maat: readonly [number, number, number];
  /** Zoveel meter hoger ligt het einde dan het begin, voor een schuine rand. */
  stijging?: number;
}

/** Wat er achter het raster zit; de grafische kaart leest dezelfde nummers in `materialen.ts`. */
export const SOORT = { woning: 0, opening: 1, begane: 2, top: 3 } as const;

/** Strook glas over een of meer vakken van één rij. */
export interface Ruit {
  a: Punt;
  b: Punt;
  onder: number;
  boven: number;
  /** Bovenkant bij `b`, als die schuin loopt. */
  bovenB?: number;
  /** Zoveel meter voor het gewone glas. */
  naarVoren?: number;
  /** Kolomnummers aan het begin en het eind. */
  kolommen: readonly [number, number];
  rij: number;
  soort: number;
}
