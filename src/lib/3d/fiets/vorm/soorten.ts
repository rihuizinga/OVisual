import type { Fietstype } from '../typen';
import type { Fietspunt } from './bouwsel';

/** Maten en uitrusting van een fiets; `lib/3d/fiets/vorm` bouwt er een vorm van. */
export interface Fietssoort {
  /** Afstand tussen de wielassen. */
  basis: number;
  wiel: number;
  voorwiel: number;
  /** Dikte van de band. */
  band: number;
  /** Trapas. */
  trapas: Fietspunt;
  crank: number;
  zadel: Fietspunt;
  /** Onder- en bovenkant van de balhoofdbuis. */
  balhoofd: readonly [Fietspunt, Fietspunt];
  /** Hoogte en halve breedte van de handvatten, en hoe ver ze achter het balhoofd zitten. */
  stuur: { hoog: number; breed: number; terug: number };
  frame: 'lage instap' | 'zwanenhals' | 'stang' | 'vouw' | 'bak';
  kettingkast: boolean;
  jasbeschermer: boolean;
  drager: boolean;
  spatborden: boolean;
  standaard: 'opzij' | 'dubbel';
  extra: readonly ('kinderzitje' | 'krat' | 'mand' | 'tassen' | 'bak' | 'voordrager')[];
  kleuren: readonly string[];
}

const STAD: Fietssoort = {
  basis: 1.12, wiel: 0.35, voorwiel: 0.35, band: 0.021, trapas: [0, 0.29, -0.08], crank: 0.17, zadel: [0, 0.96, -0.31],
  balhoofd: [[0, 0.72, 0.36], [0, 0.93, 0.29]], stuur: { hoog: 1.1, breed: 0.3, terug: 0.24 },
  frame: 'lage instap', kettingkast: true, jasbeschermer: true, drager: true, spatborden: true, standaard: 'opzij', extra: [],
  kleuren: ['#16181b', '#1f3a34', '#22314f', '#5b1f24', '#7d8a86', '#c9c3b2'],
};

export const FIETSSOORTEN: Record<Fietstype, Fietssoort> = {
  stadsfiets: STAD,
  moederfiets: {
    ...STAD, frame: 'zwanenhals', basis: 1.2, trapas: [0, 0.29, -0.06], stuur: { hoog: 1.13, breed: 0.33, terug: 0.28 },
    standaard: 'dubbel', extra: ['kinderzitje', 'voordrager', 'krat'], kleuren: ['#20262b', '#6f8f86', '#8a5a44', '#b9a88a', '#2e4a63'],
  },
  vouwfiets: {
    ...STAD, basis: 1.02, wiel: 0.235, voorwiel: 0.235, band: 0.02, trapas: [0, 0.28, -0.1], zadel: [0, 0.94, -0.32],
    balhoofd: [[0, 0.44, 0.4], [0, 0.56, 0.36]], stuur: { hoog: 1.05, breed: 0.27, terug: 0.06 }, frame: 'vouw', kettingkast: false,
    jasbeschermer: false, kleuren: ['#c2371f', '#1f4f86', '#e0dfd9', '#23262a', '#3f7a4c'],
  },
  sportfiets: {
    ...STAD, basis: 1.03, trapas: [0, 0.28, -0.09], zadel: [0, 0.99, -0.3], balhoofd: [[0, 0.72, 0.37], [0, 0.88, 0.32]],
    stuur: { hoog: 1.0, breed: 0.29, terug: -0.02 }, frame: 'stang', kettingkast: false, jasbeschermer: false, band: 0.016, drager: false,
    kleuren: ['#30373f', '#a3342b', '#2b5f8c', '#d8d5cc', '#40594a'],
  },
  bakfiets: {
    ...STAD, basis: 1.85, voorwiel: 0.25, trapas: [0, 0.29, -0.42], zadel: [0, 0.96, -0.66],
    balhoofd: [[0, 0.6, 0.03], [0, 0.95, -0.08]], stuur: { hoog: 1.12, breed: 0.33, terug: 0.24 }, frame: 'bak', jasbeschermer: true,
    standaard: 'dubbel', extra: ['bak'], kleuren: ['#1b1d20', '#26425c', '#4c5d44'],
  },
  huurfiets: { ...STAD, kleuren: ['#e8b51c'], frame: 'lage instap', extra: ['mand'] },
};
