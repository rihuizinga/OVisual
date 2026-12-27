import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Hindernis } from '../../../wereld/typen';
import { naarMidden } from '../markt/neerzetten';
import { HOLLANDS_SPOOR, LUIFEL } from './maten';

const [STRAAL_M, BEREIK_KM] = [0.22, 0.5];

/** De zuilen van de luifel, in meters rond dit middelpunt. Leeg als het station te ver weg is. */
export function hollandsSpoorHindernissen(midden: Coordinaat): Hindernis[] {
  if (afstandKm(HOLLANDS_SPOOR.PLEK, midden) > BEREIK_KM) return [];
  const punt = naarMidden(HOLLANDS_SPOOR, midden);
  const { uit: z, y, zuilen } = LUIFEL;
  const hoeken = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  return zuilen.map((x) => ({ vlak: hoeken.map(([a, b]) => punt(x + a * STRAAL_M, z + b * STRAAL_M)), van: 0, tot: y }));
}
