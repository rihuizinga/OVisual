import { klem, kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../wereld/typen';
import type { Reiziger } from '../typen';

/** Naast je op de bank, of iets verder als die tegenover je zit. */
const [NAAST_M, TEGENOVER_M] = [1.5, 2];
/** Wie achter je rug zit, spreek je niet aan. */
const [OPZIJ, RECHT_VOOR] = [1.9, 0.6];
/** Zover draaien hoofd en bovenlijf samen; je benen blijven waar ze zijn. */
const DRAAIT = 1.45;

const naar = (van: Plaats, tot: Plaats) => Math.atan2(tot.x - van.x, van.z - tot.z);

/** Hoe ver iemand die zit zich naar een ander toe draait, ten opzichte van zijn stoel. */
export const draaiZittend = (stoel: Stand, tot: Plaats) => klem(kortsteDraai(naar(stoel, tot) - stoel.hoek), -DRAAIT, DRAAIT);

/** Is dit je buurman of buurvrouw, als jij zit? */
export function isBuur(ik: Stand, { houding }: Reiziger): boolean {
  const ver = Math.hypot(houding.x - ik.x, houding.z - ik.z);
  const opzij = Math.abs(kortsteDraai(naar(ik, houding) - ik.hoek));
  // Iemand op de stoel voor je zit met de rug naar je toe.
  if (opzij < RECHT_VOOR && Math.cos(houding.hoek - ik.hoek) > 0) return false;
  return Math.abs(houding.y - ik.y) < 0.6 && opzij < OPZIJ && ver < (opzij < RECHT_VOOR ? TEGENOVER_M : NAAST_M);
}
