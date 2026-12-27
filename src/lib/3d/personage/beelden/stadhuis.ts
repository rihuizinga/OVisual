import { mouwen, romp, type Snit } from '../kleding/snit';
import { Bouwsel } from '../vorm/bouwsel';
import { hoofd } from '../vorm/hoofd';
import { beenpunt, hals, hand } from '../vorm/lijf';
import { armkoker, rondom } from '../vorm/mantel';
import { BOT, BOVENARM, ONDERARM, vast, weegArm, weegBeen } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { glij, type V3 } from '../vorm/veld';
import { neus, STEEN } from './gewaad';

const HAND = BOVENARM + ONDERARM;
const plooi = (diep: number, aantal: number) => (y: number, u: number) => diep * Math.sin(u * aantal) * glij(1.05, 0.5, y);

/** Rok van een tuniek tot boven de knie, onder een riem. */
const TUNIEK: Snit = {
  dik: 0.02,
  zoom: 0.52,
  wijd: (y) => [0.15 + 0.07 * glij(1.05, 0.55, y), 0.108 + 0.07 * glij(1.05, 0.55, y)],
  plooien: 0,
  bobbel: plooi(0.014, 4),
};
const MANTEL: Snit = {
  dik: 0.04,
  zoom: 0.22,
  wijd: (y) => [0.185 + 0.09 * glij(1.2, 0.25, y), 0.135 + 0.09 * glij(1.2, 0.25, y)],
  plooien: 0,
  bobbel: plooi(0.02, 4),
};
/** Een jurk tot op de grond die onder de borst is ingesnoerd. */
const GEWAAD: Snit = {
  dik: 0.016,
  zoom: 0.03,
  wijd: (y) => [0.128 + 0.12 * glij(1.12, 0.1, y), 0.094 + 0.12 * glij(1.12, 0.1, y)],
  plooien: 0,
  bobbel: plooi(0.02, 6),
};

/** Band om het middel. */
const riem = (bouw: Bouwsel, hoogte: number, [a, b]: readonly [number, number]) =>
  bouw.lap(
    {
      kolommen: 12,
      rijen: 3,
      punt: (u, v) => {
        const [rx, rz] = rondom(u);
        const uit = v === 0 || v === 1 ? 0.85 : 1;
        return [rx * a * uit, hoogte - v * 0.05, 0.008 + rz * b * uit];
      },
    },
    { stof: STEEN, weeg: vast(BOT.buik) },
  );

const armen = (bouw: Bouwsel, mouw: number) => {
  mouwen(bouw, { wijd: 0.016, tot: mouw }, STEEN, { rond: 16, hoog: 6 });
  const arm = armkoker(mouw - 0.05, HAND + 0.02, (langs) => 0.046 - 0.028 * langs);
  bouw.lap({ kolommen: 6, rijen: 3, punt: arm }, { stof: STEEN, weeg: weegArm, beide: true });
  hand(bouw, false);
};

const gezicht = (bouw: Bouwsel) => {
  hoofd(bouw, false, [12, 10]);
  hals(bouw, 7, 2);
};

/** Helm met een rand en een kam van voor naar achter. */
function helm(bouw: Bouwsel) {
  const opties = { stof: STOF.metaal, weeg: vast(BOT.hoofd) };
  const schaal = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const b = Math.min(1, v * 1.25) * Math.PI * 0.5;
    const rand = v === 1 ? 0.03 : 0;
    return [rx * (Math.sin(b) * 0.104 + rand), 1.675 + Math.cos(b) * 0.125 - rand * 0.4, 0.004 + rz * (Math.sin(b) * 0.122 + rand)];
  };
  bouw.lap({ kolommen: 10, rijen: 5, punt: schaal }, opties);
  const kam = (u: number, v: number): V3 => {
    const a = (u - 0.42) * Math.PI * 1.25;
    const hoog = [0.1, 0.165, 0.165, 0.1][Math.round(v * 3)]! * (u === 0 || u === 1 ? 0.75 : 1);
    return [v < 0.5 ? -0.014 : 0.014, 1.68 + Math.cos(a) * hoog, 0.004 + Math.sin(a) * hoog * 1.05];
  };
  bouw.lap({ kolommen: 7, rijen: 3, punt: kam, plat: true }, opties);
}

/** Wachter in een tuniek met een mantel op de rug en een helm. */
export function wachter(): Bouwsel {
  const bouw = new Bouwsel();
  romp(bouw, TUNIEK, STEEN, { rond: 12, hoog: 2 });
  romp(bouw, MANTEL, STEEN, { rond: 12, hoog: 2 }, { opening: (y) => 0.1 + 0.13 * glij(1.42, 1.15, y) });
  riem(bouw, 1.075, [0.192, 0.15]);
  const been = beenpunt([[0.06, 0.044], [0.2, 0.05], [0.35, 0.064], [0.5, 0.06], [0.7, 0.08]], 0.7, 0.06);
  bouw.lap({ kolommen: 7, rijen: 6, punt: been }, { stof: STEEN, weeg: weegBeen, beide: true });
  for (const kant of [-1, 1] as const) neus(bouw, kant);
  armen(bouw, 0.26);
  gezicht(bouw);
  helm(bouw);
  return bouw;
}

/** Vrouwe Justitia: een lang gewaad met een band onder de borst, en het haar in een knot. */
export function vrouwe(): Bouwsel {
  const bouw = new Bouwsel();
  romp(bouw, GEWAAD, STEEN, { rond: 24, hoog: 4 });
  riem(bouw, 1.17, [0.172, 0.145]);
  armen(bouw, 0.27);
  gezicht(bouw);
  const haar = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const b = v * Math.PI;
    // Van voren tot de haarlijn, van achteren tot in de nek.
    const a = b * (0.86 - 0.48 * glij(0.25, -0.5, rz));
    return [rx * Math.sin(a) * 0.104, 1.655 + Math.cos(a) * 0.142, 0.012 + rz * Math.sin(a) * 0.116];
  };
  bouw.lap({ kolommen: 10, rijen: 6, punt: haar }, { stof: STEEN, weeg: vast(BOT.hoofd) });
  const knot = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const b = v * Math.PI;
    return [rx * Math.sin(b) * 0.045, 1.71 + Math.cos(b) * 0.045, 0.14 + rz * Math.sin(b) * 0.042];
  };
  bouw.lap({ kolommen: 7, rijen: 4, punt: knot }, { stof: STEEN, weeg: vast(BOT.hoofd) });
  return bouw;
}
