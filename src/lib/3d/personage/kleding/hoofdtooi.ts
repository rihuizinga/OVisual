import type { Uiterlijk } from '../uiterlijk';
import { Bouwsel } from '../vorm/bouwsel';
import { streng } from '../vorm/streng';
import { GEZICHT, HOOFD, hoofdrichting, SCHEDELVELD } from '../vorm/hoofd';
import { rondom } from '../vorm/mantel';
import { BOT, vast } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { glij, heuvel, meng, tast, type V3 } from '../vorm/veld';

type Hoed = Exclude<Uiterlijk['accessoires']['hoed']['soort'], 'geen'>;
const OP_HOOFD = { weeg: vast(BOT.hoofd), groei: 0 };

/** Stolp over de schedel vanaf een schuine rand; `dik` is de afstand tot het hoofd. */
function stolp(
  bouw: Bouwsel,
  stof: number,
  rand: (rz: number) => number,
  dik: (v: number, u: number) => number,
  { rond = 34, hoog = 14, deel = 0 } = {},
) {
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const laag = Math.atan2(rand(rz), 0.1);
    const hoogte = meng(Math.PI / 2, laag, Math.min(1, v * 1.12));
    const r: V3 = [rx * Math.cos(hoogte), Math.sin(hoogte), rz * Math.cos(hoogte)];
    // De laatste rijen slaan naar binnen om.
    const t = tast(SCHEDELVELD, HOOFD, r, 0.17) + (v > 0.95 ? 0.004 : dik(v, u));
    return [HOOFD[0] + r[0] * t, HOOFD[1] + r[1] * t, HOOFD[2] + r[2] * t];
  };
  bouw.lap({ kolommen: rond, rijen: hoog, punt }, { stof, ...OP_HOOFD, deel });
}

/** Band rond het hoofd op de rand van een muts. */
function band(bouw: Bouwsel, stof: number, rand: (rz: number) => number, dik: number, hoog: number, ribbel = 0) {
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const y = rand(rz);
    const a = v * Math.PI * 2;
    const t = tast(SCHEDELVELD, [0, HOOFD[1] + y, 0], [rx, 0, rz], 0.17) + dik * 0.75 + Math.cos(a) * dik + ribbel * Math.sin(u * 230);
    return [rx * t, HOOFD[1] + y + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * hoog, rz * t];
  };
  bouw.lap({ kolommen: ribbel > 0 ? 72 : 36, rijen: 10, punt }, { stof, ...OP_HOOFD });
}

const bolletje = (bouw: Bouwsel, stof: number, [x, y, z]: V3, r: number, deel = 0, n = 14) =>
  bouw.lap(
    {
      kolommen: n,
      rijen: Math.ceil(n * 0.7),
      punt: (u, v) => {
        const [a, b] = [u * Math.PI * 2, v * Math.PI];
        return [x + Math.sin(b) * Math.cos(a) * r, y + Math.cos(b) * r, z + Math.sin(b) * Math.sin(a) * r];
      },
    },
    { stof, ...OP_HOOFD, deel },
  );

function pet(bouw: Bouwsel) {
  const rand = (rz: number) => 0.056 + 0.006 * rz;
  stolp(bouw, STOF.hoed, rand, (v, u) => 0.0235 + 0.004 * heuvel(v, 0.3, 0.3) - 0.0012 * Math.abs(Math.cos(u * Math.PI * 6)) ** 12);
  klepje(bouw, STOF.hoed);
  bolletje(bouw, STOF.hoed, [0, HOOFD[1] + 0.153, 0.013], 0.006, 0, 8);
}

function klepje(bouw: Bouwsel, stof: number, lengte = 0.074) {
  for (const kant of [1, -1]) {
    const klep = (u: number, v: number): V3 => {
      const a = (u - 0.5) * 2.1;
      const lang = lengte * Math.cos(a * 0.72) ** 0.8 * v;
      const [rx, rz] = [Math.sin(a), -Math.cos(a)];
      const t = tast(SCHEDELVELD, [0, HOOFD[1] + 0.052, 0], [rx, 0, rz], 0.17) + 0.018;
      const y =
        HOOFD[1] + 0.056 - 0.34 * lang * (0.7 + v * 0.3) - 0.02 * Math.abs(Math.sin(a)) ** 2 + kant * 0.0022 * (v > 0.95 ? 0.2 : 1);
      return [rx * t, y, rz * t - lang];
    };
    bouw.lap(
      { kolommen: 18, rijen: 6, punt: kant === 1 ? klep : (u, v) => klep(1 - u, v), plat: true, keer: kant === -1 },
      { stof, ...OP_HOOFD },
    );
  }
}

/** Hoge pet met een plat deksel, een gele band en een zwarte klep. */
export function dienstpet(bouw: Bouwsel, [rond, deel]: readonly [number, number] = [36, 0]) {
  const kant = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const rij = Math.round(v * 9);
    const op = [0.034, 0.041, 0.054, 0.07, 0.082, 0.112, 0.134, 0.141, 0.143, 0.1435][rij]!;
    const uit = [-0.004, 0.016, 0.018, 0.018, 0.0175, 0.029, 0.034, 0.031, 0.02, -0.12][rij]!;
    const t = Math.max(0.001, tast(SCHEDELVELD, [0, HOOFD[1] + 0.05, 0.006], [rx, 0, rz], 0.17) + uit);
    return [rx * t, HOOFD[1] + op - 0.016 * Math.max(0, -rz) * glij(0.08, 0.15, op) * glij(0, 0.09, t), 0.006 + rz * t];
  };
  bouw.lap(
    { kolommen: rond, rijen: 9, punt: kant },
    { stof: (_, v) => ([2].includes(Math.round(v * 9)) ? STOF.band : STOF.hoed), ...OP_HOOFD, deel },
  );
  if (deel) return;
  const embleem = (u: number, v: number): V3 => {
    const [rx, rz] = rondom((0.5 - u) * 0.13);
    const t = tast(SCHEDELVELD, [0, HOOFD[1] + 0.05, 0.006], [rx, 0, rz], 0.17) + 0.031;
    return [rx * t, HOOFD[1] + meng(0.112, 0.077, v), 0.006 + rz * t + v * 0.007];
  };
  bouw.lap({ kolommen: 6, rijen: 2, punt: embleem, plat: true }, { stof: STOF.merkje, ...OP_HOOFD });
}

function kerstmuts(bouw: Bouwsel) {
  const rand = (rz: number) => 0.05 - 0.02 * rz;
  const top = (t: number): V3 => {
    const om = glij(0.25, 1, t);
    return [0.02 * t + 0.1 * om, HOOFD[1] + 0.07 + 0.165 * Math.sin(Math.min(1, t * 1.15) * 1.75) - 0.035 * om, 0.012 + 0.055 * t];
  };
  const dik = (t: number) => meng(0.099, 0.014, t ** 0.62) * glij(-0.02, 0.01, t);
  streng(bouw, top, dik, [28, 18], { stof: STOF.hoed, weeg: vast(BOT.hoofd) });
  stolp(bouw, STOF.hoed, rand, () => 0.022);
  band(bouw, STOF.wit, rand, 0.0165, 0.021);
  bolletje(bouw, STOF.wit, top(1), 0.025);
}

function vilthoed(bouw: Bouwsel) {
  const rand = (rz: number) => 0.058 + 0.004 * rz;
  stolp(
    bouw,
    STOF.hoed,
    rand,
    (v, u) =>
      0.026 +
      0.022 * heuvel(v, 0.36, 0.3) -
      0.02 * heuvel(v, 0, 0.16) -
      0.006 * heuvel(v, 0.35, 0.2) * Math.max(0, Math.cos(u * Math.PI * 2)),
  );
  const vlak = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const heen = v < 0.5 ? v * 2 : 2 - v * 2;
    const t = tast(SCHEDELVELD, [0, HOOFD[1] + 0.058, 0], [rx, 0, rz], 0.17) + 0.018 + heen * 0.056;
    const krul = 0.014 * heen ** 2 * (Math.abs(rx) * 1.6 - 0.75);
    return [rx * t, HOOFD[1] + 0.058 + krul + (v < 0.5 ? 0.0025 : -0.0025) * (heen > 0.95 ? 0.3 : 1), rz * t * 1.03];
  };
  bouw.lap({ kolommen: 40, rijen: 10, punt: vlak }, { stof: STOF.hoed, ...OP_HOOFD });
  band(bouw, STOF.donker, (rz) => rand(rz) + 0.014, 0.0135, 0.013);
}

function helm(bouw: Bouwsel) {
  const rand = (rz: number) => 0.05 + 0.004 * rz;
  stolp(
    bouw,
    STOF.hoed,
    rand,
    (v, u) =>
      0.03 + glij(0, 0.35, v) * 0.007 * (heuvel(((u + 0.5) % 1) - 0.5, 0, 0.03) + heuvel(u - 0.5, 0, 0.03)) + 0.004 * heuvel(v, 0, 0.5),
  );
  const vlak = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const heen = v < 0.5 ? v * 2 : 2 - v * 2;
    const t = tast(SCHEDELVELD, [0, HOOFD[1] + 0.05, 0], [rx, 0, rz], 0.17) + 0.024 + heen * (0.014 + 0.026 * glij(0.5, 1, -rz));
    return [rx * t, HOOFD[1] + 0.05 - heen * 0.007 + (v < 0.5 ? 0.003 : -0.003), rz * t];
  };
  bouw.lap({ kolommen: 36, rijen: 8, punt: vlak }, { stof: STOF.hoed, ...OP_HOOFD });
}

export function hoed(soort: Hoed): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'pet') pet(bouw);
  if (soort === 'kerstmuts') kerstmuts(bouw);
  if (soort === 'hoed') vilthoed(bouw);
  if (soort === 'helm') helm(bouw);
  if (soort === 'dienstpet') {
    dienstpet(bouw);
    klepje(bouw, STOF.donker, 0.062);
  }
  if (soort === 'muts') {
    const rand = (rz: number) => 0.045 - 0.018 * rz;
    stolp(bouw, STOF.hoed, rand, (v) => 0.021 + 0.013 * heuvel(v, 0.12, 0.3));
    band(bouw, STOF.hoed, rand, 0.0115, 0.022, 0.0012);
    bolletje(bouw, STOF.wit, [0, HOOFD[1] + 0.178, 0.022], 0.027);
  }
  return bouw;
}

/** Grove muts en pet voor verderop. */
export function groveHoed(bouw: Bouwsel, deel: number) {
  stolp(
    bouw,
    STOF.hoed,
    (rz) => 0.05 - 0.012 * rz,
    () => 0.028,
    { rond: 9, hoog: 4, deel },
  );
}

/** De snor loopt van onder de neus naar de mondhoeken, en met een baard erom heen die baard in. */
function snor(bouw: Bouwsel, dik: number, ver: number) {
  const lijn = (t: number): V3 => {
    const [x, y] = [0.002 + 0.034 * ver * t, HOOFD[1] - 0.052 - 0.021 * (ver * t) ** 2.2];
    return [x, y, -tast(GEZICHT, [x, y, 0], [0, 0, -1], 0.17) + dik * 0.25];
  };
  streng(bouw, lijn, (t) => dik * Math.min(1, 0.55 + t * 3) * (1 - (ver < 1 ? 0.7 * t * t : 0.35 * t)), [8, 12], {
    stof: STOF.baard,
    weeg: vast(BOT.hoofd),
    beide: true,
  });
}

/** Een losse snor, of een baard als laagje over kaak en kin; kort ligt strak, vol valt lager. */
export function baard(soort: 'snor' | 'kort' | 'vol'): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'snor') {
    snor(bouw, 0.0068, 0.85);
    return bouw;
  }
  const vol = soort === 'vol';
  const punt = (u: number, v: number): V3 => {
    const r = hoofdrichting(u, 0.5 + v * 0.42, 0.45);
    const t = tast(SCHEDELVELD, HOOFD, r, 0.17);
    const [x, y, z] = [r[0] * t, r[1] * t, r[2] * t];
    const kant = Math.abs(x);
    const wanglijn = -0.03 - 0.03 * glij(0.074, 0.03, kant) + 0.022 * glij(-0.03, 0.005, z);
    const mond = Math.hypot(x / 0.03, (y + 0.066) / 0.0135);
    const vlak = glij(wanglijn + 0.005, wanglijn - 0.007, y) * glij(0.95, 1.2, mond) * glij(0.034, 0.018, z) * glij(-0.18, -0.13, y);
    const kin = heuvel(kant, 0, 0.035) * glij(-0.075, -0.105, y);
    const haren = 0.0014 * Math.sin(u * 260) + 0.001 * Math.sin(v * 60 + u * 90);
    const d = meng(
      vlak < 0.02 ? -0.03 : -0.007,
      (vol ? 0.0045 + 0.0025 * glij(0.0, -0.04, z) + 0.013 * kin : 0.005 + 0.004 * kin) + haren,
      vlak,
    );
    return [HOOFD[0] + r[0] * (t + d), HOOFD[1] + r[1] * (t + d) - (vol ? 0.006 * kin * vlak : 0), HOOFD[2] + r[2] * (t + d)];
  };
  bouw.lap({ kolommen: 64, rijen: 26, punt }, { stof: STOF.baard, ...OP_HOOFD, buurt: SCHEDELVELD });
  snor(bouw, vol ? 0.0066 : 0.0048, 1);
  return bouw;
}
