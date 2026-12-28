import { doos, voegSamen, type Vorm } from '../basis/vormen';
import { STAAL } from '../onderdelen/verven';

/** Rand van één deurhelft van roestvrij staal, met een hoge plaat onderaan; in het gat past het glas. Midden op nul. */
export function deurrand(breed: number, hoog: number): Vorm {
  const [stijl, plaat, boven, dik] = [0.06, 0.26, 0.1, 0.03];
  return voegSamen([
    ...[-1, 1].map((kant) => doos([dik, hoog, stijl], [0, -hoog / 2, (kant * (breed - stijl)) / 2], STAAL)),
    doos([dik, plaat, breed - 2 * stijl], [0, -hoog / 2, 0], STAAL),
    doos([dik, boven, breed - 2 * stijl], [0, hoog / 2 - boven, 0], STAAL),
  ]);
}
