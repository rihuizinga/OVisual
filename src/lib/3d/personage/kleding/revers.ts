import type { Bouwsel } from '../vorm/bouwsel';
import { weegPand, weegRomp } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { meng, type V3, type Veld } from '../vorm/veld';
import { opStof, type Opening } from './snit';

/** Revers: slaat om vanaf de knoop en loopt breed uit naar de schouder. */
export function revers(bouw: Bouwsel, veld: Veld, opening: Opening, knoop: number, breed: number) {
  const punt = (u: number, v: number): V3 => {
    const y = meng(1.462, knoop, v);
    const inkeping = v > 0.2 && v < 0.27 ? 0.72 : 1;
    const wijdte = breed * Math.sin(Math.PI * Math.min(1, (1 - v) * 0.62)) * inkeping;
    const los = u === 0 ? 0.003 : u > 0.95 ? 0.0015 : 0.0075;
    return opStof(veld, opening(y) - 0.002 + wijdte * u, y - 0.012 * u * (1 - v), los);
  };
  bouw.lap({ kolommen: 7, rijen: 26, punt, plat: true }, { stof: STOF.jas, weeg: weegRomp, beide: true });
}

/** Schuine steekzak. */
export function zakken(bouw: Bouwsel, veld: Veld, boven: number, onder: number) {
  const punt = (u: number, v: number): V3 => {
    const rand = u < 0.01 || u > 0.99;
    return opStof(veld, 0.125 + 0.02 * v + u * 0.013, meng(boven, onder, v), rand ? -0.002 : 0.0035);
  };
  bouw.lap({ kolommen: 4, rijen: 14, punt, plat: true }, { stof: STOF.jas, weeg: weegPand, beide: true });
}
