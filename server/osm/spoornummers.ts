import { readFileSync } from 'node:fs';
import type { Coordinaat, Plattegrond } from '../../src/services/ov/types.ts';

type Rij = [soort: Plattegrond['nummers'][number]['soort'], nummer: string, lat: number, lng: number, niveau: number | null];

/**
 * Stopplekken met spoornummer uit OpenStreetMap (© OpenStreetMap-bijdragers, ODbL),
 * via Overture Maps, uitgave 2026-12-16. Verversen: zie CLAUDE.md.
 */
const RIJEN = JSON.parse(readFileSync(new URL('./spoornummers.json', import.meta.url), 'utf8')) as Rij[];

export function nummersBij({ lat, lng }: Coordinaat, straal: { lat: number; lng: number }): Plattegrond['nummers'] {
  return RIJEN.filter(([, , a, b]) => Math.abs(a - lat) < straal.lat && Math.abs(b - lng) < straal.lng).map(
    ([soort, nummer, a, b]) => ({ soort, nummer, plek: { lat: a, lng: b } }),
  );
}

/** Verdieping van een stopplek, als OpenStreetMap die kent. */
export function niveauVan({ lat, lng }: Coordinaat): number | null {
  return RIJEN.find(([, , a, b]) => a === lat && b === lng)?.[4] ?? null;
}

/** Verdieping waarop de meeste treinen stoppen. */
export function perronniveau(nummers: Plattegrond['nummers']): number {
  const niveaus = nummers.filter(({ soort }) => soort === 'trein').flatMap(({ plek }) => niveauVan(plek) ?? []).sort((a, b) => a - b);
  return niveaus[Math.floor(niveaus.length / 2)] ?? 0;
}
