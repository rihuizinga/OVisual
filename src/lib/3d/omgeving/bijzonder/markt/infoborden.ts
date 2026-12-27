import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Bedienbaar, Plaats } from '../../../wereld/typen';
import { INFOBORD, INFOTEKST } from './kerk/infobord';
import * as kerk from './kerk/maten';
import { BEREIK_KM } from './klinkt';
import { naarMidden } from './neerzetten';

/** Verder dan dit hoeft niemand het bord te kennen. */
const BIJ_M = 12;
/** Zo ver ga je ervoor staan. */
const LEES_M = 0.8;

/** De borden op de Markt die je kunt lezen, vlak bij jou, in meters rond dit middelpunt. */
export function marktInfoborden(midden: Coordinaat, ik: Plaats, meld: (tekst: string) => void): Bedienbaar[] {
  if (afstandKm(kerk.PLEK, midden) > BEREIK_KM) return [];
  const punt = naarMidden(kerk, midden);
  const [x, z] = punt(INFOBORD.x, INFOBORD.z);
  if (Math.hypot(x - ik.x, z - ik.z) > BIJ_M) return [];
  const [staX, staZ] = punt(INFOBORD.x, INFOBORD.z + LEES_M);
  return [{
    id: 'infobord-hugo', naam: 'Infobord over Hugo de Groot', bereik: 1.8,
    plek: () => ({ x, y: INFOBORD.hoog, z }),
    sta: () => ({ x: staX, y: 0, z: staZ, hoek: ((kerk.KIJKT_NAAR + 180) * Math.PI) / 180 }),
    handelingen: () => [{ id: 'lees', naam: 'Lees het bord', gebaar: 'kijken', doe: () => meld(INFOTEKST) }],
  }];
}
