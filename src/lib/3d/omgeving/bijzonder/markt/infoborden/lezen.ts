import type { Coordinaat } from '@/services/ov/types';
import type { Bedienbaar, Plaats } from '../../../../wereld/typen';
import { naarMidden } from '../neerzetten';
import { BORD_HOOG, INFOBORDEN } from './lijst';

/** Verder dan dit hoeft niemand het bord te kennen. */
const BIJ_M = 12;
/** Zo ver ga je ervoor staan. */
const LEES_M = 0.8;

/** De infoborden die je kunt lezen, vlak bij jou, in meters rond dit middelpunt. */
export function infobordenBij(midden: Coordinaat, ik: Plaats, meld: (tekst: string) => void): Bedienbaar[] {
  return INFOBORDEN.flatMap((bord) => {
    const punt = naarMidden(bord, midden);
    const [x, z] = punt(0, 0);
    if (Math.hypot(x - ik.x, z - ik.z) > BIJ_M) return [];
    const [staX, staZ] = punt(0, LEES_M);
    return [{
      id: `infobord-${bord.id}`, naam: `Infobord over ${bord.naam}`, bereik: 1.8,
      plek: () => ({ x, y: BORD_HOOG, z }),
      sta: () => ({ x: staX, y: 0, z: staZ, hoek: ((bord.KIJKT_NAAR + 180) * Math.PI) / 180 }),
      handelingen: () => [{ id: 'lees', naam: 'Lees het bord', gebaar: 'kijken' as const, doe: () => meld(bord.tekst) }],
    }];
  });
}
