import type { Deurmaat } from '../soort/typen';

/**
 * Maten van een Siemens Avenio van HTM, in meters. Lengte, breedte, hoogte, instap en het aantal zitplaatsen zijn bekend, en ook dat
 * er aan elke kant vier dubbele deuren en één enkele zijn. Waar de deuren, stoelen en palen precies zitten, is geschat.
 *
 * In de tram is x opzij (rechts is plus), y omhoog vanaf de rails en z naar achteren vanaf de voorkant. Hij is gelijk van voren en van
 * achteren: bak 3 en 4 zijn bak 2 en 1, maar dan omgekeerd.
 */
export const BAK = 8.75;
export const LANG = BAK * 4;
export const HALF = 1.275;
/** Binnenkant van de wand. */
export const BINNEN = 1.2;
export const VLOER = 0.35;
export const HOOG = {
  rok: 0.22, zoom: 0.42, plint: 0.95, ruitOnder: 1, ruitBoven: 2.4, kroon: 2.52, dakrand: 3, dak: 3.15, kast: 3.6, plafond: 2.5,
} as const;
export const DEUR_ONDER = 0.3;
export const DEUR_BOVEN = 2.4;

/** De cabine zit over de hele breedte. */
export const CABINE_M = 1.8;
/** Tot hier loopt de ronde neus; daarna is de wand recht. */
export const NEUS_M = 0.95;
/** Zo breed is een halve harmonica tussen twee bakken. */
export const BALG_M = 0.22;

export type Baksoort = 'kop' | 'midden';
export const BAKKEN: readonly { soort: Baksoort; om: boolean }[] = [
  { soort: 'kop', om: false }, { soort: 'midden', om: false }, { soort: 'midden', om: true }, { soort: 'kop', om: true },
];

/** Deuren in een bak die vooruit rijdt, links en rechts. De enkele deur zit rechts, vlak achter de cabine. */
const DUBBEL: Deurmaat = { van: 6.25, tot: 7.55 };
const ENKEL: Deurmaat = { van: 1.95, tot: 2.75 };
export const deurenIn = (soort: Baksoort, kant: 1 | -1): readonly Deurmaat[] =>
  (soort === 'kop' && kant === 1 ? [ENKEL, DUBBEL] : [DUBBEL]);

/** Alle deuren van de hele tram aan één kant, van voor naar achter. */
export const alleDeuren = (kant: 1 | -1): readonly (Deurmaat & { bak: number })[] => BAKKEN.flatMap(({ soort, om }, bak) => {
  const begin = bak * BAK;
  if (!om) return deurenIn(soort, kant).map(({ van, tot }) => ({ bak, van: begin + van, tot: begin + tot }));
  return deurenIn(soort, kant === 1 ? -1 : 1).map(({ van, tot }) => ({ bak, van: begin + BAK - tot, tot: begin + BAK - van }));
});
