import type { Autosoort } from '../typen';

/**
 * Schatting van wat er in een Nederlandse stad staat: veel kleine auto's en veel grijs, zwart, wit en blauw.
 * Het zijn verhoudingen, geen telling.
 */
const SOORTEN: readonly (readonly [Autosoort, number])[] = [
  ['stadsauto', 26], ['hatchback', 34], ['stationwagen', 18], ['elektrisch', 14], ['bestelbus', 8],
];

const KLEUREN: readonly (readonly [string, number])[] = [
  ['#85898c', 17], ['#55595d', 16], ['#b9bdbf', 7], ['#15171a', 21], ['#e6e7e5', 14], ['#1d3557', 9], ['#3f6d9b', 5],
  ['#8e1b1f', 6], ['#31473a', 2], ['#b7a88c', 2], ['#c9601f', 1],
];

/** Bestelbussen zijn bijna altijd wit of grijs. */
const BUSKLEUREN: typeof KLEUREN = [['#e9eae8', 70], ['#8b8f92', 15], ['#22262a', 10], ['#1d3557', 5]];

/** Kiest naar verhouding; `t` loopt van 0 tot 1. */
function kies<T>(uit: readonly (readonly [T, number])[], t: number): T {
  let over = t * uit.reduce((som, [, deel]) => som + deel, 0);
  for (const [wat, deel] of uit) if ((over -= deel) < 0) return wat;
  return uit.at(-1)![0];
}

export const kiesSoort = (t: number): Autosoort => kies(SOORTEN, t);
export const kiesKleur = (soort: Autosoort, t: number): string => kies(soort === 'bestelbus' ? BUSKLEUREN : KLEUREN, t);
