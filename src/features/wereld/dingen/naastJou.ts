import type { Dingplekken } from '@/lib/3d/wereld/gebruik/aanwijzer';

/** Een vak in beeld, in pixels. */
export interface Vak {
  links: number;
  rechts: number;
  boven: number;
  onder: number;
}
export type Kant = 'links' | 'rechts';

/** Zoveel blijft er vrij tussen de knoppen en jou, en langs de rand. */
const [VRIJ_PX, RAND_PX] = [10, 12];
/** Smaller zijn knoppen niet meer te lezen. */
const SMALST_PX = 112;
/** Pas zo ver voorbij het midden wisselen de knoppen van kant, zodat ze niet heen en weer springen. */
const WISSEL_PX = 24;

/** Waar je hoofd en schouders in beeld staan. */
export function hoofdvak(ik: Dingplekken['ik'], breed: number, hoog: number): Vak | null {
  if (!ik) return null;
  const [boven, onder] = [ik.boven * hoog, ik.onder * hoog];
  const half = (onder - boven) * 0.45;
  return { links: ik.x * breed - half, rechts: ik.x * breed + half, boven, onder };
}

/** Zittend op een bank zie je je hele lijf; de knop om op te staan komt daar laag naast, ter hoogte van je armen. */
export const lijfvak = (hoofd: Vak): Vak => ({ ...hoofd, onder: hoofd.onder + (hoofd.onder - hoofd.boven) * 2 });

/**
 * Aan welke kant van jou de knoppen komen en hoe breed ze daar mogen zijn. Null als er aan geen kant plaats is; een kleine
 * knop (`smalst`) past eerder.
 */
export function kiesKant(
  jij: Vak, puntX: number, breed: number, { vorige, smalst = SMALST_PX }: { vorige: Kant | null; smalst?: number },
): { kant: Kant; ruimte: number } | null {
  const ruimte = { links: jij.links - VRIJ_PX - RAND_PX, rechts: breed - RAND_PX - jij.rechts - VRIJ_PX };
  const naast = puntX - (jij.links + jij.rechts) / 2;
  const liefst: Kant = Math.abs(naast) < WISSEL_PX ? (vorige ?? 'rechts') : naast < 0 ? 'links' : 'rechts';
  const nodig = Math.min(smalst, SMALST_PX);
  const kant = [liefst, liefst === 'links' ? 'rechts' as const : 'links' as const].find((een) => ruimte[een] >= nodig);
  return kant ? { kant, ruimte: Math.floor(ruimte[kant]) } : null;
}

/** De linkerkant van knoppen die naast jou staan. */
export const linksNaast = (jij: Vak, kant: Kant, links: number, eigenBreed: number) =>
  (kant === 'links' ? Math.min(links, jij.links - VRIJ_PX - eigenBreed) : Math.max(links, jij.rechts + VRIJ_PX));
