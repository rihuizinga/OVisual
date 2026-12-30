import { vloeiend } from '@/lib/rekenen/getal';
import type { Val } from './typen';

/** Vallen, even blijven zitten van de schrik, en weer opstaan. */
const [VALT_S, LIGT_S, STAAT_OP_S] = [0.4, 2.2, 1.1];
export const VAL_S = VALT_S + LIGT_S + STAAT_OP_S;
/** Zo snel ligt iemand die opzij schoof weer stil. */
const REM = 5;

/** Van 0 (staat) tot 1 (ligt). */
export function ligtDeel(sinds: number): number {
  if (sinds < VALT_S) return vloeiend(sinds / VALT_S);
  return 1 - vloeiend(Math.min(1, Math.max(0, (sinds - VALT_S - LIGT_S) / STAAT_OP_S)));
}

/** Een stukje verder in de val. Geeft hoe ver iemand opzij schuift, of null als die weer staat. */
export function volgVal(val: Val, sec: number): { dx: number; dz: number } | null {
  val.sinds += sec;
  if (val.sinds >= VAL_S) return null;
  const weg = (1 - Math.exp(-REM * sec)) / REM;
  const schuif = { dx: val.vx * weg, dz: val.vz * weg };
  val.vx *= Math.exp(-REM * sec);
  val.vz *= Math.exp(-REM * sec);
  return schuif;
}
