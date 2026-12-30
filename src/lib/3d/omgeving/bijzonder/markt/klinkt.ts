import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Punt } from '../../../spoor/spoorpad';
import { HOEK } from './beestenmarkt/plein';
import * as kerk from './kerk/maten';
import { PLEKKEN } from './leven/duifstand';
import { MIDDEN_MARKT, naarMidden } from './neerzetten';
import { ORGEL } from './orgel/maten';
import { NOORDKANT, ZUIDKANT } from './terras/maten';
import * as waag from './waag/plek';

interface Klankplekken {
  toren: Punt;
  orgel: Punt;
  hoek: number;
  terrassen: Punt[];
  /** Alle plekken waar een groepje duiven kan zitten. */
  duiven: Punt[];
}

/** Verder van het station hoort de Markt er niet bij. */
export const BEREIK_KM = 3;

/** Waar je een terras hoort. Een paar plekken samen, want elk terras apart is meer dan je oor uit elkaar houdt. */
const TERRASKLANK = [
  { bij: NOORDKANT, x: 8, z: 7.3 }, { bij: NOORDKANT, x: 30, z: 7.5 }, { bij: NOORDKANT, x: 52, z: 8 },
  { bij: ZUIDKANT, x: 16, z: 1.9 }, { bij: waag, x: 5, z: 10.5 },
  { bij: HOEK, x: 12, z: 18 }, { bij: HOEK, x: 34, z: 20 },
] as const;

/** Waar op de Markt iets klinkt, in meters rond dit middelpunt. Null als de Markt te ver weg is. */
export function klankplekken(midden: Coordinaat): Klankplekken | null {
  if (afstandKm(kerk.PLEK, midden) > BEREIK_KM) return null;
  const punt = naarMidden(kerk, midden);
  return {
    toren: punt(0, 0), orgel: punt(ORGEL.x, ORGEL.z), hoek: (kerk.KIJKT_NAAR * Math.PI) / 180,
    terrassen: TERRASKLANK.map(({ bij, x, z }) => naarMidden(bij, midden)(x, z)),
    duiven: PLEKKEN.map(([x, z]) => naarMidden(MIDDEN_MARKT, midden)(x, z)),
  };
}
