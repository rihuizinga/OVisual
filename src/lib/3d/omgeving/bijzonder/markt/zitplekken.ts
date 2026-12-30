import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { ZITHOOGTE_M, type Plaats, type Zitplek } from '../../../wereld/typen';
import { terrasstoelen } from './beestenmarkt/gasten';
import { HUGO, ZITHOOGTE } from './kerk/hugo';
import * as kerk from './kerk/maten';
import { BEREIK_KM } from './klinkt';
import { naarMidden } from './neerzetten';

/** Verder dan dit hoeft niemand een zitplek te kennen. */
const BIJ_M = 8;
/** Zo ver van de rand van de plaat zit je, en zo ver zit je naast elkaar. */
const [RAND_M, NAAST_M] = [0.18, 1.1];

/** Rondom op de brede plaat van het standbeeld van Hugo de Groot, met je rug naar hem toe: drie plaatsen per kant. */
function bijHugo(midden: Coordinaat): Zitplek[] {
  const punt = naarMidden(kerk, midden);
  const uit = HUGO.half - RAND_M;
  return [0, 1, 2, 3].flatMap((kant) => [-1, 0, 1].map((nr): Zitplek => {
    const draai = (kant * Math.PI) / 2;
    const [sin, cos] = [Math.sin(draai), Math.cos(draai)];
    const [x, z] = punt(HUGO.x + sin * uit + cos * nr * NAAST_M, HUGO.z + cos * uit - sin * nr * NAAST_M);
    return { id: `hugo-${kant}-${nr + 1}`, x, y: ZITHOOGTE - ZITHOOGTE_M, z, hoek: (kerk.KIJKT_NAAR * Math.PI) / 180 - draai };
  }));
}

let laatst: { midden: Coordinaat; plekken: Zitplek[] } | null = null;

/** Waar je op de Markt kunt zitten, vlak bij jou, in meters rond dit middelpunt. */
export function marktZitplekken(midden: Coordinaat, ik: Plaats): Zitplek[] {
  if (laatst?.midden !== midden) {
    const dichtbij = afstandKm(kerk.PLEK, midden) <= BEREIK_KM;
    laatst = { midden, plekken: dichtbij ? [...bijHugo(midden), ...terrasstoelen(midden)] : [] };
  }
  return laatst.plekken.filter(({ x, z }) => Math.abs(x - ik.x) < BIJ_M && Math.abs(z - ik.z) < BIJ_M);
}
