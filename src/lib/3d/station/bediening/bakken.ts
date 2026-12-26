import type { Bak, Baksoort } from '../../wereld/afval/afval';
import type { Drie } from '../basis/vormen';
import type { Plaats } from '../../wereld/typen';

/** Van links naar rechts op het afvaleiland: blauw, oranje en grijs. */
const VAKKEN: readonly Baksoort[] = ['papier', 'plastic', 'rest'];
const RUIMTE = 14;

/** Bakken voor de gedeelde afvalboekhouding. In een losse bak mag alles. */
export function bakkenVan(naam: string, id: string, plek: (hier: Drie) => Plaats): Bak[] {
  if (naam === 'afvalbak') return [{ id, plek: plek([0, 0.95, 0]), ruimte: RUIMTE }];
  if (naam !== 'afvaleiland') return [];
  return VAKKEN.map((soort, i) => ({ id: `${id}-${soort}`, soort, plek: plek([(i - 1) * 0.47, 0.9, 0.24]), ruimte: RUIMTE }));
}
