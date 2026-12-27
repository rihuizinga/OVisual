import type { Weer } from '@/services/ov/types';
import { deelOpUur } from '../reizigers/bezetting';

/** Hooguit zoveel voetgangers tegelijk in de kring om je heen. */
export const MEESTE = 44;
/** Samen met de reizigers en winkelende mensen in je buurt worden het er nooit meer dan dit, anders wordt een telefoon traag. */
export const SAMEN = 90;
export const BUURT_M = 110;

/** Schatting per uur, als deel van een drukke middag in het centrum. We weten niet hoeveel mensen er echt zijn. */
const WERKDAG = [
  0.05, 0.03, 0.02, 0.02, 0.02, 0.05, 0.12, 0.35, 0.5, 0.5, 0.6, 0.7,
  0.85, 0.85, 0.8, 0.8, 0.85, 0.85, 0.7, 0.55, 0.45, 0.35, 0.22, 0.12,
];
const WEEKEND = [
  0.12, 0.08, 0.05, 0.03, 0.02, 0.03, 0.06, 0.12, 0.25, 0.45, 0.7, 0.85,
  0.95, 1, 1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.42, 0.32, 0.2,
];
/** Buiten het drukke midden lopen minder mensen. */
const RUSTIGE_STRAAT = 0.6;

/** Bij regen, kou of harde wind blijven mensen liever binnen. */
function weerdeel(weer: Weer | null): number {
  if (!weer) return 1;
  const nat = weer.neerslag === 'geen' ? 1 : 0.7 - 0.3 * weer.sterkte;
  return nat * (weer.temperatuur < 2 ? 0.8 : 1) * (weer.wind > 12 ? 0.75 : 1);
}

/** Hoeveel voetgangers er nu ongeveer om je heen lopen: naar uur, dag, weer, en of je op een drukke plek bent. */
export const schatVoetgangers = (nu: number, weer: Weer | null, drukkePlek: boolean): number =>
  Math.max(1, Math.round(MEESTE * deelOpUur(nu, WERKDAG, WEEKEND) * weerdeel(weer) * (drukkePlek ? 1 : RUSTIGE_STRAAT)));
