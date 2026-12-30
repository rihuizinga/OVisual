import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { maakProjectie } from '../../../spoor/wereld';
import type { Hindernis } from '../../../wereld/typen';
import { HOEK, TRAP } from './maten';

const BEREIK_KM = 3;

/** De trap van de bibliotheek hoort op de kaart bij het plein. Je loopt er nog niet op, dus ook niet erdoorheen. */
export function campusHindernissen(midden: Coordinaat): Hindernis[] {
  if (afstandKm(HOEK, midden) > BEREIK_KM) return [];
  const [x, z] = maakProjectie(midden)([HOEK.lat, HOEK.lng]);
  const { onder: [l0, r0], deur: [l1, r1], hoog } = TRAP;
  return [{ vlak: [l0, r0, r1, l1].map(([a, b]) => [a + x, b + z] as const), van: 0, tot: hoog }];
}
