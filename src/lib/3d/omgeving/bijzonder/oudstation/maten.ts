import type { Coordinaat } from '@/services/ov/types';

/**
 * Het oude station van Delft (1885), BAG 0503100000029905. Gemeten: de omtrek (BAG) en alle goten, nokken en de toren (AHN).
 * Ramen, dakkapellen, luifel en steen zijn getekend naar een beschrijving van foto's; hun maten zijn geschat.
 *
 * Plekken in meters vanaf de noordwesthoek: `u` loopt langs het gebouw naar het zuiden, `v` naar het busplein.
 */
export const HOEK: Coordinaat = { lat: 52.0068594, lng: 4.3562606 };
export const LANGS = [0.2897, 0.9571] as const;
export const DWARS = [0.9571, -0.2897] as const;

/** Rechthoekig deel met een eigen dak: leien rondom steil omhoog, daarboven flauw zink tot de nok. */
export interface Deel {
  u: readonly [number, number];
  v: readonly [number, number];
  goot: number;
  /** Bovenkant van de leien, en hoe ver die naar binnen ligt. */
  leien: number;
  inspring: number;
  nok: number;
}

export const DELEN = {
  noord: { u: [0, 10], v: [0, 11.5], goot: 8.6, leien: 14.6, inspring: 2.1, nok: 15.6 },
  noordvleugel: { u: [10, 29.6], v: [0, 11.1], goot: 6.7, leien: 10.3, inspring: 1.9, nok: 11.1 },
  midden: { u: [29.6, 44], v: [0, 15], goot: 12, leien: 15.4, inspring: 1.9, nok: 16.8 },
  zuidvleugel: { u: [44, 54.1], v: [0, 12.1], goot: 6.6, leien: 9.7, inspring: 1.9, nok: 10.5 },
  zuid: { u: [54.1, 62.7], v: [0, 12.6], goot: 6, leien: 9.9, inspring: 2.2, nok: 10.6 },
} as const satisfies Record<string, Deel>;

/** Het middenstuk van de voorgevel springt iets naar voren en eindigt in een topgevel. */
export const VOORSPRONG = { u: [32.8, 40.8], v: 15.6 } as const;
/** Trapsgewijs smaller: halve breedte en hoogte. */
export const TOPGEVEL = [[4, 12], [3.4, 13.1], [2.9, 13.1], [2.5, 14.6], [1.5, 15.3], [1.1, 16.1], [0, 16.9]] as const;

/** Het torentje tegen het middendeel: straal en hoogte van elke ring, van onder naar boven. De spits is geschat. */
export const TOREN = {
  u: 28.2, v: 12.45, half: 1.4, romp: 13.2,
  ringen: [
    [1.62, 13.2, 'steen'], [1.62, 13.6, 'steen'], [1.2, 13.6, 'open'], [1.2, 16.2, 'steen'], [1.55, 16.3, 'steen'], [1.55, 16.6, 'koepel'],
    [1.75, 17.3, 'koepel'], [1.7, 18, 'koepel'], [1.2, 18.9, 'koepel'], [0.62, 19.6, 'steen'], [0.62, 19.8, 'open'], [0.5, 21, 'koepel'],
    [0.72, 21.3, 'koepel'], [0.62, 21.9, 'koepel'], [0.2, 22.5, 'koepel'], [0.07, 23.2, 'koepel'], [0.02, 25.4, 'koepel'],
  ],
} as const;

export type Kant = 'voor' | 'achter' | 'noord' | 'zuid';
export interface Raam {
  kant: Kant;
  /** Plek van de gevel, en het midden van het raam daarlangs. */
  gevel: number;
  midden: number;
  onder: number;
  breed: number;
  hoog: number;
}

const rij = (kant: Kant, gevel: number, [onder, breed, hoog]: readonly [number, number, number], ...midden: readonly number[]): Raam[] =>
  midden.map((plek) => ({ kant, gevel, midden: plek, onder, breed, hoog }));

export const RAMEN: readonly Raam[] = [
  // Noordpaviljoen: twee lagen met drie rondbogen, ook om de hoek.
  ...rij('voor', 11.5, [1.2, 1.5, 3], 1.9, 5, 8.1), ...rij('voor', 11.5, [5.2, 1.4, 2.5], 1.9, 5, 8.1),
  ...rij('noord', 0, [1.2, 1.5, 3], 2, 5.75, 9.5), ...rij('noord', 0, [5.2, 1.4, 2.5], 2, 5.75, 9.5),
  ...rij('achter', 0, [5.2, 1.4, 2.5], 2.4, 7.6), ...rij('achter', 0, [1.6, 1.4, 2.8], 2.4, 7.6),
  // Noordvleugel: smalle ramen, twee aan twee, en een deur naast de toren.
  ...rij('voor', 11.1, [1.3, 0.95, 3.1], 11.5, 12.8, 15.1, 16.4, 18.7, 20, 22.3, 23.6), ...rij('voor', 11.1, [0.7, 1.2, 3.7], 25.5),
  // Middendeel: beneden drie deuren onder de luifel, boven een raam, drie dicht bij elkaar en weer een.
  ...rij('voor', 15.6, [0.8, 1.5, 3.7], 34.4, 36.8, 39.2), ...rij('voor', 15, [1.4, 1.2, 3.1], 31.3, 42.4),
  ...rij('voor', 15.6, [7, 1.25, 3.4], 35.2, 36.8, 38.4), ...rij('voor', 15, [7, 1.2, 3.3], 31.3, 42.4),
  ...rij('voor', 15.72, [12.9, 0.8, 1.5], 36.3, 37.3),
  ...rij('achter', 0, [6.6, 1.1, 3.4], 31.8, 33.1, 36.2, 37.5, 40.6, 41.9),
  ...rij('zuid', 44, [7.4, 1.1, 2.8], 13.6),
  // Zuidvleugel en zuidpaviljoen: één laag.
  ...rij('voor', 12.1, [1.3, 1.3, 3.3], 45.8, 49, 52.2), ...rij('voor', 12.6, [1.1, 2.2, 3.5], 56.4, 60.4),
  ...rij('zuid', 62.7, [1.2, 1.5, 3.2], 2.4, 6.3, 10.2),
];

export interface Dakkapel {
  kant: 'voor' | 'achter';
  midden: number;
  /** Plek van de voorkant. */
  gevel: number;
  onder: number;
  breed: number;
  hoog: number;
  steen: boolean;
}

const kapel = (kant: 'voor' | 'achter', gevel: number, onder: number, steen: boolean, ...midden: readonly number[]): Dakkapel[] =>
  midden.map((plek) => ({ kant, gevel, onder, steen, midden: plek, breed: steen ? 2.1 : 1.3, hoog: steen ? 3.2 : 2.1 }));

export const DAKKAPELLEN: readonly Dakkapel[] = [
  ...kapel('voor', 11.2, 8.8, true, 5), ...kapel('achter', 0.3, 8.8, true, 5), ...kapel('achter', 0.3, 12.2, true, 36.8),
  ...kapel('voor', 10.7, 7.75, false, 12.2, 15.8, 19.4, 23), ...kapel('voor', 11.7, 7.55, false, 45.8, 49, 52.2),
  ...kapel('voor', 12.3, 6.2, true, 58.4), ...kapel('achter', 0.3, 6.2, true, 58.4),
];

/** Lage glazen aanbouw aan de tuin met een plat dak dat ver oversteekt. */
export const AANBOUW = { u: [21.1, 58.7], v: -2.8, dakU: [9, 60], dakV: -5.6, dak: [4.75, 5.15], paal: 6.1 } as const;
/** Schuine luifel boven de treden; de plek komt van de luchtfoto. */
export const LUIFEL = { u: [33, 40.6], v: [15.7, 20.2], hoog: [4.9, 3.9] } as const;
export const TREDEN = { u: [33, 40.6], v: [15.6, 18], aantal: 5, hoog: 0.8 } as const;

/** De naam op de rand van de luifel en op het dak aan de tuinkant. `plek` is hoe ver voor de gevel, `uit` naar welke kant je hem leest. */
export const NAAM = 'Pavarotti';
export const NAMEN = [
  { midden: 36.8, plek: LUIFEL.v[1] + 0.06, onder: LUIFEL.hoog[1] + 0.12, maat: 0.32, uit: 1 },
  { midden: 36.8, plek: AANBOUW.dakV - 0.06, onder: AANBOUW.dak[1] + 0.05, maat: 0.24, uit: -1 },
] as const;

/** Dakramen aan de zuidkant van twee daken; aantal en plek langs het dak komen van de luchtfoto. */
export const DAKRAMEN = [{ deel: 'noord', midden: [3.6, 5.75, 7.9] }, { deel: 'midden', midden: [5.4, 8.6] }] as const;

const PINAKEL_V = VOORSPRONG.v - 0.15;
/** Zuiltjes op de topgevel; plek en maat zijn geschat. */
export const PINAKELS = [
  { u: 33, v: PINAKEL_V, y: 12, hoog: 1.7, half: 0.22 }, { u: 40.6, v: PINAKEL_V, y: 12, hoog: 1.7, half: 0.22 },
  { u: 34.1, v: PINAKEL_V, y: 13.2, hoog: 1.3, half: 0.17 }, { u: 39.5, v: PINAKEL_V, y: 13.2, hoog: 1.3, half: 0.17 },
  { u: 36.8, v: PINAKEL_V, y: 16.9, hoog: 1.5, half: 0.2 },
] as const;
export const MEDAILLON = { u: 36.8, v: VOORSPRONG.v + 0.12, y: 15.55, straal: 0.5 } as const;

/** Hoeken met blokken natuursteen, met de kant waar ze heen kijken en hoe hoog de muur is. */
export const HOEKEN = ([
  [0, 11.5, -1, 1, 8.1], [10, 11.5, 1, 1, 8.1], [0, 0, -1, -1, 8.1],
  [29.6, 0, -1, -1, 11.5], [44, 0, 1, -1, 11.5], [44, 15, 1, 1, 11.5], [32.8, 15.6, -1, 1, 11.5], [40.8, 15.6, 1, 1, 11.5],
  [62.7, 12.6, 1, 1, 5.5], [54.1, 12.6, -1, 1, 5.5], [62.7, 0, 1, -1, 5.5],
] as const).map(([u, v, uitU, uitV, tot]) => ({ u, v, uitU, uitV, tot }));
