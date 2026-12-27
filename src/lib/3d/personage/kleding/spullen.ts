import { Bouwsel } from '../vorm/bouwsel';
import { boek } from './boek';
import { streng } from '../vorm/streng';
import { HOOFD } from '../vorm/hoofd';
import { BOT, BOVENARM, ONDERARM, plekOpArm, vast, type Weger } from '../vorm/skelet';
import { DEEL, STOF } from '../vorm/stof';
import { glij, type V3 } from '../vorm/veld';

interface Blok {
  midden: V3;
  maat: V3;
  rond: number;
  stof: number;
  weeg: Weger;
  deel?: number;
  fijn?: number;
  kantel?: number;
}

/** Doos met ronde hoeken: een bol die naar de zijkanten is geduwd. */
export function blok(bouw: Bouwsel, { midden: [mx, my, mz], maat: [bx, by, bz], rond, stof, weeg, deel, fijn = 16, kantel = 0 }: Blok) {
  const macht = (waarde: number) => Math.sign(waarde) * Math.abs(waarde) ** 0.28;
  const [c, s] = [Math.cos(kantel), Math.sin(kantel)];
  const punt = (u: number, v: number): V3 => {
    const [a, b] = [u * Math.PI * 2, v * Math.PI];
    const [nx, ny, nz] = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const vlak = macht(Math.sin(b));
    const [x, y, z] = [
      macht(Math.cos(a)) * vlak * (bx - rond) + nx * rond,
      macht(Math.cos(b)) * (by - rond) + ny * rond,
      macht(Math.sin(a)) * vlak * (bz - rond) + nz * rond,
    ];
    return [mx + x, my + y * c - z * s, mz + y * s + z * c];
  };
  bouw.lap({ kolommen: fijn, rijen: Math.round(fijn * 0.75), punt }, { stof, weeg, deel, groei: 0 });
}

const HOOFDVAST = vast(BOT.hoofd);

function bril(bouw: Bouwsel, rondGlas: boolean, deel: number) {
  const opties = { stof: STOF.bril, weeg: HOOFDVAST, deel };
  const [z, y] = [-0.0955, HOOFD[1] + 0.0];
  const glas = (t: number): V3 => {
    const a = t * Math.PI * 2;
    const macht = rondGlas ? 1 : 0.55;
    const [c, s] = [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** macht, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** macht];
    const x = 0.0335 + c * (rondGlas ? 0.0225 : 0.0245);
    return [x, y - 0.001 + s * (rondGlas ? 0.0215 : 0.0165), z + 0.1 * Math.max(0, x - 0.012) ** 1.35 * 1.6];
  };
  const ring = (u: number, v: number): V3 => {
    const [p, h] = [glas(v === 1 ? 0 : v), u * Math.PI * 2];
    const [dx, dy] = [p[0] - 0.0335, p[1] - y];
    const l = Math.hypot(dx, dy) || 1;
    const r = 0.0019;
    return [p[0] + (dx / l) * Math.cos(h) * r, p[1] + (dy / l) * Math.cos(h) * r, p[2] + Math.sin(h) * r];
  };
  bouw.lap({ kolommen: 6, rijen: 26, punt: ring }, { ...opties, beide: true, groei: 0 });
  streng(
    bouw,
    (t) => [-0.011 + 0.022 * t, y + 0.004 + 0.003 * Math.sin(t * Math.PI), z - 0.001],
    () => 0.0018,
    [6, 5],
    opties,
  );
  streng(
    bouw,
    (t) => [0.057 + 0.0225 * glij(0, 0.25, t), y + 0.005 - 0.012 * glij(0.85, 1, t), -0.084 + 0.1 * t],
    () => 0.0018,
    [6, 9],
    { ...opties, beide: true },
  );
}

function koptelefoon(bouw: Bouwsel) {
  const deel = DEEL.koptelefoon;
  const beugel = (u: number, v: number): V3 => {
    const [a, rond] = [(v - 0.5) * 3.0, u * Math.PI * 2];
    const dik = Math.cos(rond) * 0.0055;
    return [Math.sin(a) * (0.108 + dik), HOOFD[1] + 0.006 + Math.cos(a) * (0.145 + dik), 0.012 + Math.sin(rond) * 0.0105];
  };
  bouw.lap({ kolommen: 10, rijen: 22, punt: beugel }, { stof: STOF.donker, weeg: HOOFDVAST, deel, groei: 0 });
  const schelp = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const [r, x] =
      v < 0.3
        ? [0.036 * (v / 0.3), 0.088]
        : v < 0.75
          ? [0.036 + 0.002 * Math.sin((v - 0.3) * 7), 0.088 + (v - 0.3) * 0.062]
          : [0.036 * Math.cos((v - 0.75) * 6.28), 0.116];
    return [x, HOOFD[1] - 0.002 + Math.cos(a) * r * 1.12, 0.012 + Math.sin(a) * r];
  };
  bouw.lap(
    { kolommen: 18, rijen: 12, punt: schelp },
    { stof: (_, v) => (v < 0.5 ? STOF.donker : STOF.metaal), weeg: HOOFDVAST, beide: true, deel, groei: 0 },
  );
}

const HAND = plekOpArm(BOVENARM + ONDERARM + 0.085);
const IN_HAND = vast(BOT.handR);

/** Een vervoerspas, en het apparaat waarmee een conducteur die leest: een dikke telefoon met de lezer aan de kop. */
function pasEnScanner(bouw: Bouwsel, [x, y, z]: V3) {
  const pas = { weeg: IN_HAND, deel: DEEL.pas };
  blok(bouw, { midden: [x - 0.0195, y - 0.018, z - 0.004], maat: [0.0012, 0.043, 0.027], rond: 0.001, stof: STOF.wit, fijn: 12, ...pas });
  for (const keer of [false, true]) {
    const streep = (u: number, v: number): V3 => [x - (keer ? 0.0211 : 0.0179), y - 0.002 - v * 0.02, z - 0.004 + (u - 0.5) * 0.05];
    bouw.lap({ kolommen: 1, rijen: 1, plat: true, keer, punt: streep }, { stof: STOF.scherm, groei: 0, ...pas });
  }
  const scanner = { weeg: IN_HAND, deel: DEEL.scanner };
  blok(bouw, { midden: [x - 0.024, y, z - 0.004], maat: [0.0085, 0.08, 0.039], rond: 0.006, stof: STOF.donker, ...scanner });
  blok(bouw, { midden: [x - 0.021, y - 0.076, z - 0.004], maat: [0.0135, 0.015, 0.035], rond: 0.006, stof: STOF.band, ...scanner });
  const scherm = (u: number, v: number): V3 => [x - 0.0329, y - 0.05 + v * 0.115, z - 0.004 + (u - 0.5) * 0.064];
  bouw.lap({ kolommen: 1, rijen: 1, plat: true, keer: true, punt: scherm }, { stof: STOF.scherm, groei: 0, ...scanner });
}

function inHand(bouw: Bouwsel) {
  // De handpalm kijkt in rust naar het lijf: daar ligt de telefoon tegenaan.
  const tel = plekOpArm(BOVENARM + ONDERARM + 0.1);
  blok(bouw, {
    midden: [tel[0] - 0.022, tel[1], tel[2] - 0.004],
    maat: [0.0042, 0.076, 0.037],
    rond: 0.003,
    stof: STOF.donker,
    weeg: IN_HAND,
    deel: DEEL.telefoon,
  });
  bouw.lap(
    {
      kolommen: 1,
      rijen: 1,
      plat: true,
      keer: true,
      punt: (u, v) => [tel[0] - 0.0266, tel[1] + (v - 0.5) * 0.138, tel[2] - 0.004 + (u - 0.5) * 0.064],
    },
    { stof: STOF.scherm, weeg: IN_HAND, deel: DEEL.telefoon, groei: 0 },
  );
  pasEnScanner(bouw, tel);
  boek(bouw);
  // De beker staat rechtop zodra de onderarm naar voren wijst.
  const beker = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const [r, lang] =
      v < 0.1 ? [0.001 + v * 0.27, 0] : v < 0.8 ? [0.028 + (v - 0.1) * 0.014, (v - 0.1) * 0.15] : [0.0378 * (1 - v) * 5, 0.105];
    return [HAND[0] - 0.036 + Math.cos(a) * r, HAND[1] - 0.008 + Math.sin(a) * r, HAND[2] + 0.042 - lang];
  };
  bouw.lap({ kolommen: 16, rijen: 12, punt: beker }, { stof: STOF.beker, weeg: IN_HAND, deel: DEEL.beker, groei: 0 });
  const deksel = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const r = [0.001, 0.034, 0.0405, 0.0405, 0.001][Math.round(v * 4)]!;
    const lang = [0.116, 0.116, 0.11, 0.1, 0.1][Math.round(v * 4)]!;
    return [HAND[0] - 0.036 + Math.cos(a) * r, HAND[1] - 0.008 + Math.sin(a) * r, HAND[2] + 0.042 - lang];
  };
  bouw.lap({ kolommen: 16, rijen: 4, punt: deksel }, { stof: STOF.donker, weeg: IN_HAND, deel: DEEL.beker, groei: 0 });
}

function stok(bouw: Bouwsel) {
  const opties = { weeg: vast(BOT.stok), deel: DEEL.stok };
  streng(
    bouw,
    (t) => [0, 0.012 - 0.86 * t, 0],
    () => 0.0095,
    [8, 4],
    { ...opties, stof: STOF.hout },
  );
  streng(
    bouw,
    (t) => [0, 0.012 + 0.014 * Math.sin(t * Math.PI), 0.045 - 0.105 * t],
    () => 0.0135,
    [8, 8],
    { ...opties, stof: STOF.hout },
  );
  streng(
    bouw,
    (t) => [0, -0.82 - 0.04 * t, 0],
    () => 0.0125,
    [8, 2],
    { ...opties, stof: STOF.donker },
  );
}

function koffer(bouw: Bouwsel, fijn: number) {
  const opties = { weeg: vast(BOT.koffer), deel: DEEL.koffer };
  blok(bouw, { ...opties, midden: [0, 0.33, 0], maat: [0.185, 0.275, 0.115], rond: 0.035, stof: STOF.koffer, fijn });
  if (fijn < 14) {
    // Zonder steel lijkt een koffer van een meter of tien los achter iemand aan te zweven.
    for (const x of [-0.07, 0.07]) {
      blok(bouw, { ...opties, midden: [x, 0.75, 0.075], maat: [0.006, 0.17, 0.006], rond: 0.003, stof: STOF.metaal, fijn: 4 });
    }
    blok(bouw, { ...opties, midden: [0, 0.925, 0.068], maat: [0.085, 0.0125, 0.0125], rond: 0.0115, stof: STOF.donker, fijn: 4 });
    return;
  }
  for (const x of [-0.12, -0.06, 0, 0.06, 0.12]) {
    blok(bouw, { ...opties, midden: [x, 0.33, 0], maat: [0.008, 0.255, 0.1195], rond: 0.004, stof: STOF.koffer, fijn: 10 });
  }
  blok(bouw, { ...opties, midden: [0, 0.33, 0], maat: [0.187, 0.277, 0.005], rond: 0.003, stof: STOF.donker, fijn: 14 });
  for (const x of [-0.07, 0.07])
    streng(
      bouw,
      (t) => [x, 0.58 + 0.34 * t, 0.075],
      () => 0.006,
      [6, 2],
      { ...opties, stof: STOF.metaal },
    );
  blok(bouw, { ...opties, midden: [0, 0.925, 0.068], maat: [0.085, 0.0125, 0.0125], rond: 0.0115, stof: STOF.donker, fijn: 10 });
  for (const [x, z] of [
    [-0.13, 0.075],
    [0.13, 0.075],
    [-0.13, -0.075],
    [0.13, -0.075],
  ] as const) {
    blok(bouw, { ...opties, midden: [x, 0.036, z], maat: [0.014, 0.036, 0.034], rond: 0.013, stof: STOF.donker, fijn: 10 });
  }
}

/** Kleine dingen die maar een paar mensen dragen, samen in één vorm. */
export function spullen(): Bouwsel {
  const bouw = new Bouwsel();
  bril(bouw, true, DEEL.brilRond);
  bril(bouw, false, DEEL.brilRecht);
  koptelefoon(bouw);
  inHand(bouw);
  stok(bouw);
  koffer(bouw, 20);
  return bouw;
}

export { koffer as groveKoffer };
