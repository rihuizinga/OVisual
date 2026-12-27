import type { Stand } from '../wereld/typen';

export type Autosoort = 'stadsauto' | 'hatchback' | 'stationwagen' | 'elektrisch' | 'bestelbus';

/** Een auto die ergens staat; de voorkant kijkt naar `hoek` en `x`, `z` is het midden. */
export interface Geparkeerd extends Stand {
  id: string;
  soort: Autosoort;
  /** Kleur van de lak. */
  kleur: string;
  /** Welk verzonnen kenteken erop zit. */
  kenteken: number;
  /** Hoe steil hij staat: positief is met de neus omhoog, in radialen. */
  helling: number;
  /** Alleen als hij rijdt: hoe ver de voorwielen om zijn, en hoe ver hij gereden heeft. */
  rit?: { stuur: number; gereden: number };
  /** Aan welke kant een laadpaal staat, als hij aan de stroom hangt: 1 is rechts. */
  laadt?: 1 | -1;
}
