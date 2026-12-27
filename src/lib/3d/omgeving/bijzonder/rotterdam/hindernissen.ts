import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Hindernis } from '../../../wereld/typen';
import { naarMidden } from '../markt/neerzetten';
import type { Punt2 } from '../markt/vorm/typen';
import { GLASDAK, HALTEKAP, HALTEKAPPEN, HOEK, METRO, ROTTERDAM, STEILE_WAND, VOETSTUK } from './maten';
import { tussen } from './vlakken';

const [PAAL_M, BEREIK_KM] = [0.12, 0.6];

/** Palen onder een haltekap: van het begin tot het eind, op gelijke afstand. */
export const palen = ([a, b]: readonly [Punt2, Punt2]): Punt2[] =>
  Array.from({ length: HALTEKAP.stijlen }, (_, i) => tussen(a, b, (i + 0.5) / HALTEKAP.stijlen));

/** Waar je op het plein omheen loopt, in meters rond dit middelpunt. Leeg als het station te ver weg is. */
export function rotterdamHindernissen(midden: Coordinaat): Hindernis[] {
  if (afstandKm(ROTTERDAM.PLEK, midden) > BEREIK_KM) return [];
  // Deze maten staan al in oost en zuid; alleen het middelpunt verschuift.
  const punt = naarMidden(ROTTERDAM, midden);
  const om = ([x, z]: Punt2): Punt2[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => [x + a * PAAL_M, z + b * PAAL_M]);
  const [mx, mz] = METRO.midden;
  const [sin, cos] = [Math.sin((METRO.graden * Math.PI) / 180), Math.cos((METRO.graden * Math.PI) / 180)];
  const metro = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]): Punt2 => {
    const [opzij, langs] = [a * METRO.half, b * METRO.lang];
    return [mx + opzij * cos + langs * sin, mz - opzij * sin + langs * cos];
  });
  const lageZijde: Punt2[] = [STEILE_WAND.begin, STEILE_WAND.eind, [HOEK.schouder[0], HOEK.schouder[2]], [119.3, 123.2]];
  const vlakken = [GLASDAK.hoeken, lageZijde, VOETSTUK, metro, ...HALTEKAPPEN.flatMap(palen).map(om)];
  return vlakken.map((vlak) => ({ vlak: vlak.map(([x, z]) => punt(x, z)), van: 0, tot: HALTEKAP.dak }));
}
