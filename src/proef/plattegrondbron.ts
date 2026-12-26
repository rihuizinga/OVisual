import type { Plattegrond } from '@/services/ov/types';

/** Haalt de plattegrond bij de eigen server. */
export async function haalPlattegrond(code: string): Promise<Plattegrond> {
  const antwoord = await fetch(`/api/plattegrond?station=${code}`);
  if (!antwoord.ok) throw new Error(`Geen plattegrond voor ${code}: ${antwoord.status}`);
  return (await antwoord.json()) as Plattegrond;
}
