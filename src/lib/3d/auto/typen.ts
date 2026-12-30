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
  /** Alleen als er iemand in zit: hoe ver de voorwielen om zijn, hoe ver hij gereden heeft, en of de lampen en remlichten aan zijn. */
  rit?: { stuur: number; gereden: number; licht?: boolean; remt?: boolean; achteruit?: boolean };
  /** Deuken, van 0 (gaaf) tot 3. */
  schade?: { voor: number; achter: number };
  /** Aan welke kant een laadpaal staat, als hij aan de stroom hangt: 1 is rechts. */
  laadt?: 1 | -1;
}
