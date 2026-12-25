import type { Loopstap } from '@/services/ov/types';

/** Aanwijzing voor onderweg, zoals "Trap omhoog" of "75 meter lopen". */
export function looptekst({ soort, richting, meters }: Loopstap): string {
  if (soort === 'lopen') return `${Math.max(5, Math.round(meters / 5) * 5)} meter lopen`;
  const middel = soort === 'trap' ? 'Trap' : 'Lift of helling';
  return richting ? `${middel} ${richting}` : `${middel} nemen`;
}

export const PIJL = { omhoog: '↑', omlaag: '↓' } as const;
