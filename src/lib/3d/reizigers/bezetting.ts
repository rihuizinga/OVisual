import { nederlandseTijd } from '@/lib/nederlandseTijd';
import { klem } from '@/lib/rekenen/getal';

/** Hooguit zoveel mensen tegelijk; meer kan een telefoon niet vloeiend tekenen. */
export const MEESTE = 60;
const MINSTE = 3;
const VLAK_VOOR_VERTREK_MIN = 12;

/** Schatting per uur van de dag, als deel van een drukke spits. We weten niet hoeveel mensen er echt zijn. */
const WERKDAG = [
  0.12, 0.05, 0.03, 0.03, 0.04, 0.15, 0.45, 0.9, 1, 0.75, 0.6, 0.6,
  0.65, 0.65, 0.7, 0.8, 0.95, 1, 0.85, 0.6, 0.5, 0.45, 0.4, 0.28,
];
const WEEKEND = [
  0.2, 0.1, 0.04, 0.03, 0.03, 0.08, 0.15, 0.25, 0.4, 0.5, 0.6, 0.7,
  0.75, 0.75, 0.75, 0.75, 0.75, 0.7, 0.6, 0.5, 0.45, 0.45, 0.42, 0.32,
];

export interface Vertrektijd {
  spoor: string;
  verwacht: string;
  gepland?: string;
  bestemming?: string;
  rit?: string;
  /** Grotere stops onderweg. */
  via?: readonly string[];
}

/** Leest een schatting per uur af, vloeiend van het ene uur naar het volgende. */
export function deelOpUur(nu: number, werkdag: readonly number[], weekend: readonly number[]): number {
  const { datum, tijd } = nederlandseTijd(new Date(nu));
  const dag = new Date(`${datum}T12:00:00Z`).getUTCDay();
  const [uur, minuut] = tijd.split(':').map(Number) as [number, number];
  const reeks = dag === 0 || dag === 6 ? weekend : werkdag;
  return reeks[uur]! + (reeks[(uur + 1) % 24]! - reeks[uur]!) * (minuut / 60);
}

const deelVanSpits = (nu: number) => deelOpUur(nu, WERKDAG, WEEKEND);

/** Hoe dichtbij het volgende vertrek van deze sporen is: 1 vlak ervoor, 0 als er voorlopig niets gaat. */
export function naderend(vertrekken: readonly Vertrektijd[], nu: number, sporen: readonly string[]): number {
  let eerste = Infinity;
  for (const { spoor, verwacht } of vertrekken) {
    const minuten = (Date.parse(verwacht) - nu) / 60_000;
    if (minuten > -0.5 && sporen.includes(spoor)) eerste = Math.min(eerste, minuten);
  }
  return klem(1 - eerste / VLAK_VOOR_VERTREK_MIN);
}

/** Hoeveel reizigers er nu ongeveer op het station zijn: naar uur en dag, en iets meer vlak voor een vertrek. */
export function schatReizigers(nu: number, vertrekken: readonly Vertrektijd[]): number {
  const sporen = [...new Set(vertrekken.map(({ spoor }) => spoor))];
  const extra = 0.25 * naderend(vertrekken, nu, sporen);
  return Math.round(klem((deelVanSpits(nu) + deelVanSpits(nu) * extra) * MEESTE * 0.9, MINSTE, MEESTE));
}
