import type { Laadnieuws, Laadstap } from '@/lib/3d/wereld/laden/klaarzetter';

/** Zo noemen we wat er later nog bij komt. */
const NAMEN: Partial<Record<Laadstap, string>> = {
  straten: 'de straten', huizen: 'de huizen', mensen: 'de vertrektijden', weer: 'het weer',
};

/** Eén zin over wat er nog niet is als je alvast begint; leeg als alles er staat. */
export function laterZin({ later }: Pick<Laadnieuws, 'later'>): string {
  const namen = later.flatMap((stap) => NAMEN[stap] ?? []);
  if (namen.length === 0) return '';
  const lijst = namen.length === 1 ? namen[0]! : `${namen.slice(0, -1).join(', ')} en ${namen.at(-1)}`;
  const een = namen.length === 1 && lijst.startsWith('het');
  return `${lijst[0]!.toUpperCase()}${lijst.slice(1)} ${een ? 'laat' : 'laten'} op zich wachten. Je kunt alvast rondlopen.`;
}
