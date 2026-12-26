import type { Coordinaat } from '@/services/ov/types';

/**
 * Nieuwe Kerk, Markt 80, BAG 0503100000000209. Gemeten: omtrek en steunberen (BAG), nokken, goten en de breedte van de toren op elke
 * hoogte (AHN, 0,5 meter), en waar baksteen, lichte en donkere steen in elkaar overgaan (luchtfoto, die de zuidkant laat zien).
 * De hoogte van 108,75 meter komt van de kerk zelf. Geschat: de indeling van ramen en nissen.
 * Meters vanaf het midden van de toren: x naar rechts (zuid), z naar het plein, gezien van het plein.
 */
export const PLEK: Coordinaat = { lat: 52.0120964, lng: 4.3602194 };
export const KIJKT_NAAR = 238.3;

/** Halve breedte en hoogten van elk deel van de toren. */
export const VIERKANT = { half: 6.3, tot: 42.5 } as const;
export const LICHT = { half: 5.1, tot: 63.5 } as const;
export const DONKER = { half: 4.65, tot: 76.5 } as const;
/** Spits van onder naar boven: halve breedte en hoogte. */
export const SPITS = [[4.8, 76.5], [3.05, 79.6], [2.35, 88], [1.05, 94], [0.18, 105.4]] as const;
export const TOP = 108.75;
export const STEUNBEER = { plek: 5.45, breed: 1.7, uit: 2.3 } as const;

/** Van de zijbeuken: binnen- en buitenkant, nok en het begin en eind langs de kerk. */
export const ZIJBEUKEN = [
  { binnen: 6.4, buiten: 14.8, nok: 10.4, voor: 4.1 },
  { binnen: -6.4, buiten: -14.4, nok: -10.8, voor: -7.6 },
] as const;
export const ZIJBEUK = { goot: 12, nok: 16.6, tot: -49.2 } as const;
export const SCHIP = { half: 6.6, goot: 19, nok: 29.5, tot: -55.7 } as const;
export const DWARS = { z: -55.7, half: 6.5, links: -19.1, rechts: 14.6, goot: 20.4, nok: 29.4, schild: -11.4 } as const;
/** Koor: hoog middendeel met een omgang eromheen, allebei met een veelhoekig eind. */
export const KOOR = { x: -0.9, half: 6.9, goot: 26, nok: 34.7, omgang: 15, laag: 13, hoog: 19, rond: -80.7 } as const;
