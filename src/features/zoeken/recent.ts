import type { Halte, Zoekvraag } from '@/services/ov/types';

export type RecenteReis = Pick<Zoekvraag, 'van' | 'naar'>;

const SLEUTEL = 'ovisual.recent';
const AANTAL = 3;

const isHalte = (halte: unknown): halte is Halte => typeof (halte as Halte | null)?.id === 'string';

/** Laatste reizen, alleen op dit toestel. */
export function leesRecent(): RecenteReis[] {
  try {
    const lijst = JSON.parse(localStorage.getItem(SLEUTEL) ?? '[]') as RecenteReis[];
    return lijst.filter(({ van, naar }) => isHalte(van) && isHalte(naar)).slice(0, AANTAL);
  } catch {
    return [];
  }
}

export function bewaarRecent({ van, naar }: RecenteReis) {
  const andere = leesRecent().filter((reis) => reis.van.id !== van.id || reis.naar.id !== naar.id);
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify([{ van, naar }, ...andere].slice(0, AANTAL)));
  } catch {
    // Zonder opslag, bijvoorbeeld in een privévenster, werkt zoeken gewoon door.
  }
}
