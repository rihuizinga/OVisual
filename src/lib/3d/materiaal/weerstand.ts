import type { Weer } from '@/services/ov/types';

/** Hoe nat de wereld is: 0 is droog, 1 is een stevige bui. Alle vloeren buiten delen deze waarde. */
export const NAT = { value: 0 };

/** Van motregen is alles al nat; plassen komen pas bij een echte bui. */
export function natVan(weer: Weer | null): number {
  if (weer?.neerslag !== 'regen') return 0;
  return Math.min(1, 0.4 + 0.75 * weer.sterkte);
}
