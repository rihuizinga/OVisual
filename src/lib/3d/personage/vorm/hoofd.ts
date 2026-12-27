import { Bouwsel } from './bouwsel';
import { rondom } from './mantel';
import { BOT, vast } from './skelet';
import { STOF } from './stof';
import { bol, ellips, hap, smelt, spiegel, staaf, tast, type V3, type Veld } from './veld';

/** Midden van het hoofd, tussen de oren. Maten hieronder: x opzij, y omhoog, f naar voren. */
export const HOOFD: V3 = [0, 1.655, 0];
const op = (x: number, y: number, f: number): V3 => [x, HOOFD[1] + y, HOOFD[2] - f];

const SCHEDEL = smelt(0.05, ellips(op(0, 0.036, -0.014), [0.081, 0.09, 0.1]), ellips(op(0, -0.026, 0.028), [0.066, 0.08, 0.066]));
const KAAK = smelt(
  0.045,
  spiegel(staaf(op(0.041, -0.053, 0.012), op(0.011, -0.093, 0.064), 0.021, 0.0165)),
  bol(op(0, -0.095, 0.069), 0.0155),
);
const WANGEN = spiegel(bol(op(0.0375, -0.03, 0.06), 0.028));
const KASSEN = spiegel(ellips(op(0.033, 0.0, 0.109), [0.024, 0.017, 0.02]));
const OGEN = spiegel(ellips(op(0.0325, -0.001, 0.068), [0.0195, 0.0145, 0.0195]));
const NEUS = smelt(
  0.012,
  staaf(op(0, 0.014, 0.086), op(0, -0.03, 0.108), 0.0068, 0.0112),
  bol(op(0, -0.0335, 0.1045), 0.0112),
  spiegel(ellips(op(0.0125, -0.037, 0.0935), [0.0085, 0.0075, 0.011])),
);
const MOND = smelt(
  0.009,
  ellips(op(0, -0.0655, 0.077), [0.03, 0.022, 0.0165]),
  staaf(op(-0.013, -0.0605, 0.0885), op(0.013, -0.0605, 0.0885), 0.0044),
  staaf(op(-0.01, -0.0705, 0.0875), op(0.01, -0.0705, 0.0875), 0.0055),
);

export const GEZICHT: Veld = smelt(
  0.01,
  smelt(0.017, smelt(0.012, hap(0.022, smelt(0.035, SCHEDEL, KAAK, WANGEN), KASSEN), OGEN), NEUS),
  MOND,
);
/** Hoofd zonder neus en mond: de basis voor haar, baard en mutsen. */
export const SCHEDELVELD: Veld = smelt(0.035, SCHEDEL, KAAK, WANGEN);

/** Richting vanuit het midden van het hoofd; u rond, v van kruin naar kin. */
export function hoofdrichting(u: number, v: number, dicht: number): V3 {
  const [rx, rz] = rondom(u, dicht);
  // Meer rijen rond ogen, neus en mond.
  const hoogte = Math.PI * (v + 0.055 * Math.sin(v * Math.PI * 2) * (dicht > 0 ? 1 : 0));
  return [rx * Math.sin(hoogte), Math.cos(hoogte), rz * Math.sin(hoogte)];
}

const OOR: V3 = [0.079, HOOFD[1] - 0.006, 0.012];

/** Oorschelp: een schuine schijf met een opstaande rand en een lel. */
function oor(u: number, v: number): V3 {
  const hoek = u * Math.PI * 2;
  const [langs, dwars] = [Math.cos(hoek), Math.sin(hoek)];
  const lel = langs < 0 ? 0.8 : 1;
  const r = v < 0.4 ? v / 0.4 : v < 0.75 ? 1 : 1 - (v - 0.75) * 2;
  const hoog = v < 0.4 ? 0.004 + 0.007 * (v / 0.4) ** 3 : v < 0.75 ? 0.011 - 0.006 * ((v - 0.4) / 0.35) : -0.006;
  const breed = 0.0175 * r * (langs > 0 ? 1 : 0.82);
  const [y, z] = [langs * 0.031 * r * lel, dwars * breed + langs * 0.005 * r];
  return [OOR[0] + hoog + z * 0.38, OOR[1] + y, OOR[2] + z];
}

export function hoofd(
  bouw: Bouwsel, fijn: boolean, [kolommen, rijen]: readonly [number, number] = fijn ? [60, 46] : [16, 12],
  stof: number | ((u: number, v: number, p: V3) => number) = STOF.hoofd,
) {
  const dicht = fijn ? 0.55 : 0.4;
  const punt = (u: number, v: number): V3 => {
    const r = hoofdrichting(u, v, dicht);
    const t = tast(GEZICHT, HOOFD, r, 0.17);
    return [HOOFD[0] + r[0] * t, HOOFD[1] + r[1] * t, HOOFD[2] + r[2] * t];
  };
  bouw.lap({ kolommen, rijen, punt }, { stof, weeg: vast(BOT.hoofd), buurt: GEZICHT, groei: 0 });
  if (fijn) bouw.lap({ kolommen: 18, rijen: 9, punt: oor }, { stof: STOF.huid, weeg: vast(BOT.hoofd), beide: true, groei: 0 });
}
