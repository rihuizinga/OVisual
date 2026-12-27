import type { Plek3 } from '../../../pand/bouwer';
import { MATERIAAL, type Kleur } from '../../../pand/typen';

/** Waar een vlak van gemaakt is. Steen en lei delen hun nummer, en dus hun tekening, met de gewone gebouwen. */
export const STOF = {
  baksteen: MATERIAAL.baksteen, verf: MATERIAAL.stuc, hout: MATERIAAL.hout, steen: MATERIAAL.natuursteen, lei: MATERIAAL.lei,
  /** Helder glas met kleine ruitjes, glas in lood, kerkglas, galmborden, wijzerplaat, bladgoud, brons, blad, lampjes en krijt. */
  ruitjes: 30, lood: 31, kerkglas: 32, galm: 33, klok: 34, goud: 35, brons: 36, blad: 37, lamp: 38, krijt: 39,
  /** Zwart verweerde natuursteen, ruwe torensteen met gaatjes, een lichte wijzerplaat en een regel gouden letters. */
  verweerd: 40, ruw: 41, lichteklok: 42, opschrift: 43,
  /** Koopwaar op de markt, zie `tekenWaren.ts`. Alles blijft onder de 64. */
  fruit: 44, kaas: 45, brood: 46, stapel: 47,
  /** Marktzeil: banen in deze kleur en wit. */
  zeil: 48,
  /** Raam met een paar grote ruiten. Of er 's avonds licht brandt, hangt af van de precieze kleur. */
  ruit: 49,
  /** Kaartje of schermpje met een bedrag erop, zie `tekenPrijs.ts`. */
  prijs: 55,
  /** Stroopwafels, plat op tafel. */
  wafel: 56,
  /** Stalen platen, een pui met hoge ruiten en een plafond van houten delen, zie `tekenPlaat.ts`. */
  staal: 50, pui: 51, delen: 52,
  /** Klok van losse gouden streepjes en wijzers zonder plaat, en een dak van smalle banen glas of zonnepanelen. */
  streepklok: 53, zonnedak: 54,
} as const;
export type Stof = (typeof STOF)[keyof typeof STOF];

export interface Verf {
  kleur: Kleur;
  stof: Stof;
}

/** Punt in het vlak van een gevel: naar rechts en omhoog, gezien van buiten. */
export type Punt2 = readonly [number, number];
export type { Plek3 };

/** Opening in een muur, met de omtrek tegen de klok in gezien van buiten. */
export interface Gat {
  omtrek: readonly Punt2[];
  /** Zo diep ligt de vulling achter de muur, in meters. */
  diep: number;
  vulling: Verf;
  /** Kleur van de zijkanten; anders die van de muur. */
  dag?: Verf;
}
