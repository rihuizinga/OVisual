import { readFileSync } from 'node:fs';
import type { Coordinaat, Plattegrond } from '../../src/services/ov/types.ts';

type Rij = [soort: Plattegrond['nummers'][number]['soort'], nummer: string, lat: number, lng: number];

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
