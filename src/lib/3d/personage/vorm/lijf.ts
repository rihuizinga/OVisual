import { Bouwsel } from './bouwsel';
import { armkoker, omhul, rondom, verloop } from './mantel';
import { BOVENARM, HEUP, KNOKKELS, ONDERARM, plekOpArm, SCHOUDER, BOT, weegArm, weegBeen, weegRomp } from './skelet';
import { STOF } from './stof';
import { bol, ellips, glij, smelt, spiegel, staaf, type V3, type Veld } from './veld';

/** Borst, buik en heupen zonder hals en armen. */
export const ROMP: Veld = smelt(
  0.07,
  ellips([0, 1.295, 0.006], [0.152, 0.165, 0.102]),
  ellips([0, 1.1, 0.004], [0.135, 0.17, 0.092]),
  ellips([0, 0.955, 0.008], [0.165, 0.115, 0.108]),
  staaf([-0.122, 1.398, 0.014], [0.122, 1.398, 0.014], 0.052),
  spiegel(bol([0.072, 0.925, 0.046], 0.085)),
  spiegel(staaf([0.02, 1.438, 0.026], [0.115, 1.412, 0.016], 0.03, 0.038)),
);

export const HALS: Veld = staaf([0, 1.42, 0.028], [0, 1.6, 0.004], 0.066, 0.056);

const BEEN: Veld = spiegel(
  smelt(
    0.03,
    staaf([HEUP[0], 0.93, 0.004], [HEUP[0] + 0.002, 0.53, -0.004], 0.088, 0.054),
    staaf([HEUP[0], 0.5, 0], [HEUP[0], 0.1, 0.006], 0.052, 0.036),
  ),
);
const ARM: Veld = spiegel(staaf(SCHOUDER, plekOpArm(BOVENARM + ONDERARM), 0.055, 0.03));
/** Alles bij elkaar, voor zachte schaduw in oksels, onder de kin en tussen de benen. */
export const LIJF: Veld = (x, y, z) => Math.min(ROMP(x, y, z), HALS(x, y, z), BEEN(x, y, z), ARM(x, y, z));

/** Dikte van de blote arm, langs de arm vanaf de schouder. */
const ARMDIKTE = [
  [0, 0.05],
  [0.08, 0.05],
  [0.18, 0.045],
  [0.28, 0.038],
  [0.34, 0.041],
  [0.44, 0.034],
  [0.52, 0.0265],
  [0.56, 0.026],
] as const;

export function blotArm(bouw: Bouwsel, hoeken: number, rijen: number, van = 0.06) {
  bouw.lap(
    { kolommen: hoeken, rijen, punt: armkoker(van, BOVENARM + ONDERARM + 0.03, (ver) => verloop(ARMDIKTE, ver)) },
    { stof: STOF.huid, weeg: weegArm, buurt: LIJF, beide: true, groei: 0.6 },
  );
}

const BEENDIKTE = [
  [0.08, 0.036],
  [0.14, 0.038],
  [0.28, 0.053],
  [0.38, 0.056],
  [0.46, 0.05],
  [0.52, 0.054],
  [0.62, 0.062],
  [0.78, 0.078],
  [0.9, 0.088],
] as const;

/** Kuit zit achter, scheen is vlakker. */
export function beenpunt(dikte: readonly (readonly [number, number])[], boven: number, onder: number, extra = 0) {
  return (u: number, v: number): V3 => {
    const y = boven + (onder - boven) * v;
    const [rx, rz] = rondom(u);
    const kuit = 0.012 * glij(0.2, 0.3, y) * glij(0.46, 0.36, y);
    const r = verloop(dikte, y) + extra;
    return [HEUP[0] + rx * r, y, rz * r + kuit + 0.004];
  };
}

/** Benen onder een rok, jurk of korte broek: bloot of met een panty. */
export function blotBenen(bouw: Bouwsel, hoeken: number, rijen: number) {
  bouw.lap(
    { kolommen: hoeken, rijen, punt: beenpunt(BEENDIKTE, 0.8, 0.07) },
    { stof: STOF.kous, weeg: weegBeen, buurt: LIJF, beide: true, groei: 0.7 },
  );
}

/** Hals tot in de trui; de bovenkant zit in het hoofd. */
export function hals(bouw: Bouwsel, hoeken: number, rijen: number) {
  const vorm = omhul({ veld: HALS, midden: [0, 1.62, 0.006], tot: 1.425, helling: 0.11, koepel: 0.05, ver: 0.105 });
  bouw.lap({ kolommen: hoeken, rijen, punt: vorm }, { stof: STOF.huid, weeg: weegRomp, buurt: LIJF });
}

interface Vinger {
  x: number;
  lengte: number;
  dik: number;
}
/** Van wijsvinger naar pink; x is langs de knokkels, naar voren. */
const VINGERS: Vinger[] = [
  { x: 0.027, lengte: 0.072, dik: 0.0092 },
  { x: 0.0085, lengte: 0.081, dik: 0.0096 },
  { x: -0.0095, lengte: 0.075, dik: 0.0092 },
  { x: -0.0265, lengte: 0.058, dik: 0.008 },
];

/** Halve breedte en dikte van de handpalm, in meters vanaf de pols. */
const PALM_BREED = [
  [0, 0.0265],
  [0.02, 0.031],
  [0.055, 0.0395],
  [0.085, 0.0395],
  [0.106, 0.036],
] as const;
const PALM_DIK = [
  [0, 0.0225],
  [0.03, 0.0205],
  [0.07, 0.0165],
  [0.106, 0.0098],
] as const;

function duim(bouw: Bouwsel, doe: { stof: number; beide: boolean; groei: number }) {
  const pols = BOVENARM + ONDERARM;
  // De duim begint breed bij de pols en buigt naar de wijsvinger toe.
  const [voet, top] = [plekOpArm(pols + 0.018), plekOpArm(pols + 0.1)];
  const omtrek = staafpunt(
    [voet[0] - 0.003, voet[1], voet[2] - 0.019],
    [top[0] - 0.013, top[1], top[2] - 0.054],
    (t) => 0.0165 - 0.0068 * t + 0.0012 * Math.sin(t * 8),
    0.012,
  );
  const metDuim = (p: V3) => {
    const los = glij(0.005, 0.03, voet[1] - p[1]);
    return [
      [p[0] < 0 ? BOT.handL : BOT.handR, 1 - los],
      [p[0] < 0 ? BOT.duimL : BOT.duimR, los],
    ] as [number, number][];
  };
  bouw.lap({ kolommen: 9, rijen: 8, punt: omtrek }, { ...doe, weeg: metDuim });
}

/** Hand langs de arm: handpalm kijkt naar het lijf, duim naar voren. */
export function hand(bouw: Bouwsel, fijn: boolean) {
  const pols = BOVENARM + ONDERARM;
  const s = 0.976;
  const palm = (u: number, v: number): V3 => {
    const langs = -0.012 + v * 0.118;
    const dicht = v === 1 ? 0.05 : 1;
    const [x, y, z] = plekOpArm(pols + langs);
    const [rx, rz] = rondom(u);
    return [x + rx * verloop(PALM_DIK, langs) * s * dicht, y, z + rz * verloop(PALM_BREED, langs) * dicht];
  };
  const doe = { stof: STOF.hand, beide: true, groei: 0.2 };
  bouw.lap({ kolommen: fijn ? 12 : 6, rijen: fijn ? 6 : 2, punt: palm }, { ...doe, weeg: weegArm });
  const vinger = (p: V3) => {
    const b = p[0] < 0 ? BOT.handL : BOT.handR;
    const ver = Math.hypot(Math.abs(p[0]) - KNOKKELS[0], p[1] - KNOKKELS[1]);
    const onder = KNOKKELS[1] - p[1];
    const mee = onder < 0 ? 0 : glij(0, 0.016, ver);
    const top = glij(0.03, 0.056, ver);
    return [
      [b, 1 - mee],
      [b + 1, mee * (1 - top)],
      [p[0] < 0 ? BOT.vingertopL : BOT.vingertopR, mee * top],
    ] as [number, number][];
  };
  if (!fijn) {
    const want = staafpunt(plekOpArm(pols + 0.095), plekOpArm(pols + 0.165), () => 0.012, 0.03);
    bouw.lap({ kolommen: 5, rijen: 2, punt: want }, { ...doe, weeg: vinger });
    return;
  }
  for (const { x, lengte, dik: r } of VINGERS) {
    const [a, b] = [plekOpArm(pols + 0.078), plekOpArm(pols + 0.098 + lengte)];
    const punt = staafpunt(
      [a[0], a[1], a[2] - x],
      [b[0] - 0.004, b[1], b[2] - x * 1.04],
      (t) => r * (1.08 - 0.24 * t + 0.04 * Math.sin(t * 9)),
      r,
    );
    bouw.lap({ kolommen: 7, rijen: 7, punt }, { ...doe, weeg: vinger });
  }
  duim(bouw, doe);
}

/** Staaf met ronde uiteinden van a naar b; `breed` rekt hem naar voren en achteren uit. */
export function staafpunt(a: V3, b: V3, dik: (t: number) => number, breed: number) {
  return (u: number, v: number): V3 => {
    const t = v;
    const rond =
      Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (0.1 - t) / 0.1) ** 2));
    const [rx, rz] = rondom(u);
    const r = dik(t) * Math.max(rond, 0.02);
    const z = breed > 0.02 ? breed * Math.max(rond, 0.02) : r;
    return [a[0] + (b[0] - a[0]) * t + rx * r, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + rz * z];
  };
}
