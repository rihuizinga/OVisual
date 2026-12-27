import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Punt } from '../../../spoor/spoorpad';
import * as kerk from './kerk/maten';
import { naarMidden } from './neerzetten';
import { ORGEL } from './orgel/maten';

/** Verder van het station hoort de Markt er niet bij. */
export const BEREIK_KM = 3;

/** Waar op de Markt iets klinkt, in meters rond dit middelpunt. Null als de Markt te ver weg is. */
export function klankplekken(midden: Coordinaat): { toren: Punt; orgel: Punt; hoek: number } | null {
  if (afstandKm(kerk.PLEK, midden) > BEREIK_KM) return null;
  const punt = naarMidden(kerk, midden);
  return { toren: punt(0, 0), orgel: punt(ORGEL.x, ORGEL.z), hoek: (kerk.KIJKT_NAAR * Math.PI) / 180 };
}
