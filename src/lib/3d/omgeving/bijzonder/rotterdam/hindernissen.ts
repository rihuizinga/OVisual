import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Hindernis } from '../../../wereld/typen';
import { naarMidden } from '../markt/neerzetten';
import type { Punt2 } from '../markt/vorm/typen';
import { GLASDAK, HALTEKAP, HALTEKAPPEN, ROTTERDAM } from './maten';
import { tussen } from './vlakken';

const [PAAL_M, BEREIK_KM] = [0.12, 0.6];

/** Palen onder een haltekap: van het begin tot het eind, op gelijke afstand. */
export const palen = ([a, b]: readonly [Punt2, Punt2]): Punt2[] =>
  Array.from({ length: HALTEKAP.stijlen }, (_, i) => tussen(a, b, (i + 0.5) / HALTEKAP.stijlen));

/** Het glazen dak en de palen van de haltekappen op het plein, in meters rond dit middelpunt. Leeg als het station te ver weg is. */
export function rotterdamHindernissen(midden: Coordinaat): Hindernis[] {
  if (afstandKm(ROTTERDAM.PLEK, midden) > BEREIK_KM) return [];
  // Deze maten staan al in oost en zuid; alleen het middelpunt verschuift.
  const punt = naarMidden(ROTTERDAM, midden);
  const om = ([x, z]: Punt2): Punt2[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => [x + a * PAAL_M, z + b * PAAL_M]);
  const vlakken = [GLASDAK.hoeken, ...HALTEKAPPEN.flatMap(palen).map(om)];
  return vlakken.map((vlak) => ({ vlak: vlak.map(([x, z]) => punt(x, z)), van: 0, tot: HALTEKAP.dak }));
}
