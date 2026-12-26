import type { Bouwsel } from './bouwsel';
import { HOOFD, SCHEDELVELD } from './hoofd';
import { omhul } from './mantel';
import { BOT, type Gewicht } from './skelet';
import { STOF } from './stof';
import { ellips, glij, meng, smelt, tast, type V3, type Veld } from './veld';

const DOEK: Veld = smelt(
  0.05,
  (x, y, z) => SCHEDELVELD(x, y, z) - 0.012,
  ellips([0, 1.662, 0.02], [0.092, 0.12, 0.108]),
  ellips([0, 1.52, 0.018], [0.082, 0.08, 0.082]),
);
const OMSLAG: Veld = smelt(
  0.05,
  // Ruim genoeg om over de kraag van een jas te vallen.
  ellips([0, 1.52, 0.016], [0.088, 0.07, 0.09]),
  ellips([0, 1.475, 0.02], [0.118, 0.06, 0.12]),
  ellips([0, 1.42, 0.016], [0.146, 0.06, 0.13]),
);

/** Hoofddoek: een rand om het gezicht, strak over het hoofd en soepel om hals en schouders. */
export function hoofddoek(bouw: Bouwsel, fijn = true, deel = 0) {
  const weeg = ([, y]: V3): Gewicht => {
    const los = glij(1.57, 1.47, y);
    return [
      [BOT.hoofd, 1 - los],
      [BOT.borst, los],
    ];
  };
  const afwerking = { stof: STOF.hoed, weeg, groei: 0.4, deel, buurt: SCHEDELVELD };
  // Vanuit het midden van het hoofd, van de rand om het gezicht tot het achterhoofd.
  const kop = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const [zij, op] = [Math.sin(a), Math.cos(a)];
    const rand = 1 / Math.hypot(zij / 0.72, op / (op > 0 ? 0.68 : 0.93));
    const hoek = v < 0.09 ? rand : meng(rand, Math.PI, ((v - 0.09) / 0.91) ** 1.1);
    const r: V3 = [Math.sin(hoek) * zij, Math.sin(hoek) * op, -Math.cos(hoek)];
    const dik =
      v < 0.03
        ? -0.04
        : v < 0.09
          ? 0.0
          : 0.004 * Math.sin(Math.min(1, v * 5) * Math.PI) + 0.0025 * Math.sin(hoek * 13 + zij * 3) * glij(0.1, 0.3, v);
    const t = tast(DOEK, HOOFD, r, 0.3) + dik;
    return [HOOFD[0] + r[0] * t, HOOFD[1] + r[1] * t, HOOFD[2] + r[2] * t];
  };
  bouw.lap({ kolommen: fijn ? 48 : 12, rijen: fijn ? 26 : 5, punt: kop }, afwerking);
  const strak = omhul({ veld: OMSLAG, midden: [0, 1.56, 0.014], tot: 1.385, koepel: 0.001, ver: 0.3 });
  const val = (u: number, v: number): V3 => {
    const [x, y, z] = strak(u, 0.002 + v * 0.998);
    const h = Math.atan2(x, -z);
    const plooi = 0.0065 * Math.sin(y * 120 + 2.2 * Math.cos(h) + h * 0.8) * glij(0, 0.15, v) + 0.005 * Math.sin(h * 9) * glij(0.6, 1, v);
    const k = (v === 1 ? 0.93 : 1) + plooi / (Math.hypot(x, z) || 1);
    return [x * k, y, z * k];
  };
  bouw.lap({ kolommen: fijn ? 48 : 10, rijen: fijn ? 24 : 4, punt: val }, afwerking);
}
