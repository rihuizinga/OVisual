import type { Toeval } from '@/lib/rekenen/toeval';
import type { Plaats, Stand } from '../../wereld/typen';

/** Een plek zoveel meter vooruit en opzij, met dezelfde kijkrichting. */
export const stap = ({ x, y, z, hoek }: Stand, vooruit: number, opzij = 0): Stand =>
  ({ x: x + Math.sin(hoek) * vooruit + Math.cos(hoek) * opzij, y, z: z - Math.cos(hoek) * vooruit + Math.sin(hoek) * opzij, hoek });

/** Afstand over de vloer; op een andere verdieping is alles oneindig ver. */
export const ver = (a: Plaats, b: Plaats) => (Math.abs(a.y - b.y) > 1.5 ? Infinity : Math.hypot(a.x - b.x, a.z - b.z));

/** Kiest er een; wat zwaarder weegt, komt vaker aan de beurt. */
export function kiesGewogen<T>(keuzes: readonly T[], gewicht: (keuze: T) => number, toeval: Toeval): T | undefined {
  const gewichten = keuzes.map(gewicht);
  let rest = toeval() * gewichten.reduce((som, deel) => som + deel, 0);
  return keuzes.find((_, i) => (rest -= gewichten[i]!) <= 0) ?? keuzes.at(-1);
}
