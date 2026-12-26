import { AANLIGGEN, type Bouwsel } from './bouwsel';
import { BOT, type Gewicht, type Weger } from './skelet';
import { STOF } from './stof';
import { glij, type V3 } from './veld';

/** Lang haar beweegt mee met het hoofd, en lager steeds meer met de rug. */
export const weegHaar = ([, y]: V3): Gewicht => {
  const los = glij(1.6, 1.42, y);
  return [
    [BOT.hoofd, 1 - los],
    [BOT.borst, los],
  ];
};
interface Garen {
  stof?: number;
  beide?: boolean;
  weeg?: Weger;
  deel?: number;
  voorop?: boolean;
  groei?: (p: V3) => number;
}

/** Streng haar langs een lijn; `dik` kan golven voor een vlecht. */
export function streng(
  bouw: Bouwsel,
  lijn: (t: number) => V3,
  dik: (t: number, hoek: number) => number,
  [rond, rijen]: readonly [number, number],
  { stof = STOF.haar, beide = false, weeg = weegHaar, deel = 0, voorop = false, groei }: Garen = {},
) {
  const punt = (u: number, v: number): V3 => {
    const [a, b] = [lijn(Math.max(0, v - 0.02)), lijn(Math.min(1, v + 0.02))];
    const [x, y, z] = lijn(v);
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(dx, dy, dz) || 1;
    // Twee assen dwars op de lijn, met x zoveel mogelijk opzij.
    const [ex, ey, ez] = [1 - (dx / l) ** 2, -(dx * dy) / l ** 2, -(dx * dz) / l ** 2];
    const e = Math.hypot(ex, ey, ez) || 1;
    const [fx, fy, fz] = [(dy * ez - dz * ey) / l / e, (dz * ex - dx * ez) / l / e, (dx * ey - dy * ex) / l / e];
    const h = u * Math.PI * 2;
    const r = dik(v, h);
    const [c, s] = [Math.cos(h) * r, Math.sin(h) * r];
    return [x + (ex / e) * c + fx * s, y + (ey / e) * c + fy * s, z + (ez / e) * c + fz * s];
  };
  const wapper = voorop ? () => AANLIGGEN.voorop : ([, y]: V3) => glij(1.6, 1.4, y) * 0.6;
  bouw.lap({ kolommen: rond, rijen, punt }, { stof, weeg, groei: groei ?? (voorop ? 1 : 0), beide, deel, wapper });
}
