import { Bouwsel } from '../vorm/bouwsel';
import { BOT, vast } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { streng } from '../vorm/streng';
import type { V3 } from '../vorm/veld';
import type { Gereedschap } from '../uiterlijk';
import { blok } from './spullen';

const STEEL = vast(BOT.stok);
const LOS = vast(BOT.koffer);

type Weeg = ReturnType<typeof vast>;
const staaf = (bouw: Bouwsel, van: V3, tot: V3, dik: number, stof: number, weeg: Weeg) =>
  streng(
    bouw,
    (t) => [van[0] + (tot[0] - van[0]) * t, van[1] + (tot[1] - van[1]) * t, van[2] + (tot[2] - van[2]) * t],
    () => dik,
    [7, 3],
    {
      stof,
      weeg,
    },
  );

/** Zak die van boven dichtgeknepen is en onder uitzakt; `top` is waar de hand zit. */
function zakje(bouw: Bouwsel, [mx, top, mz]: V3, hoog: number, breed: number, weeg: Weeg, stof: number) {
  const punt = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const bol = Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.55 * (0.62 + 0.38 * v);
    const kreuk = 1 + 0.07 * Math.sin(a * 5 + v * 4) * (1 - 0.5 * v);
    const r = v < 0.07 ? 0.035 - v * 0.2 : Math.max(0.018, breed * bol * kreuk);
    return [mx + Math.sin(a) * r, top + 0.05 - v * hoog, mz + Math.cos(a) * r * 0.82];
  };
  bouw.lap({ kolommen: 20, rijen: 14, punt }, { stof, weeg, groei: 0 });
}

/** Platte dweil: steel, scharnier en een doek met rafels. */
function dweil(bouw: Bouwsel, x: number, z: number, weeg: Weeg, hoog = 0) {
  staaf(bouw, [x, hoog + 0.03, z], [x, hoog + 1.12, z], 0.011, STOF.metaal, weeg);
  staaf(bouw, [x, hoog + 1.1, z], [x, hoog + 1.36, z], 0.0145, STOF.koffer, weeg);
  blok(bouw, { midden: [x, hoog + 0.045, z], maat: [0.03, 0.022, 0.024], rond: 0.01, stof: STOF.koffer, weeg, fijn: 8 });
}

/** De doek van de dweil ligt plat op de vloer, hoe schuin de steel ook staat; daarom hangt hij los. */
function dweildoek(bouw: Bouwsel, weeg: Weeg) {
  const punt = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const rafel = v > 0.7 ? 1 + 0.06 * Math.sin(a * 17) : 1;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const vlak = (w: number) => Math.sign(w) * Math.abs(w) ** 0.45;
    return [vlak(x) * 0.2 * v * rafel, 0.034 - 0.026 * v ** 4, vlak(z) * 0.075 * v * rafel];
  };
  bouw.lap({ kolommen: 34, rijen: 6, punt, plat: true }, { stof: STOF.wit, weeg, groei: 0 });
}

/** Grijper: lange steel met een handvat en een bek van twee vingers. */
function grijper(bouw: Bouwsel) {
  staaf(bouw, [0, 0.09, 0], [0, 0.92, 0], 0.009, STOF.metaal, STEEL);
  blok(bouw, { midden: [0, 0.96, 0], maat: [0.014, 0.055, 0.02], rond: 0.01, stof: STOF.koffer, weeg: STEEL, fijn: 10 });
  staaf(bouw, [0, 0.92, 0.02], [0, 0.89, 0.075], 0.007, STOF.koffer, STEEL);
  for (const kant of [-1, 1]) {
    staaf(bouw, [0, 0.1, 0], [kant * 0.028, 0.055, 0], 0.006, STOF.koffer, STEEL);
    staaf(bouw, [kant * 0.028, 0.055, 0], [kant * 0.009, 0.0, 0], 0.007, STOF.koffer, STEEL);
  }
  zakje(bouw, [0, 0, 0], 0.5, 0.15, LOS, STOF.tas);
}

function doek(bouw: Bouwsel) {
  const punt = (u: number, v: number): V3 => {
    const [a, b] = [u - 0.5, v - 0.5];
    const golf = 0.006 * Math.sin(u * 11) * Math.cos(v * 9);
    return [0.268 + golf - 0.35 * (a * a + b * b) * 0.12, 0.775 + b * 0.17, 0.012 + a * 0.16];
  };
  for (const keer of [false, true]) {
    bouw.lap({ kolommen: 8, rijen: 8, punt, plat: true, keer }, { stof: STOF.koffer, weeg: vast(BOT.handR), groei: 0 });
  }
}

const wiel = (bouw: Bouwsel, x: number, z: number) =>
  blok(bouw, { midden: [x, 0.05, z], maat: [0.016, 0.05, 0.05], rond: 0.015, stof: STOF.donker, weeg: LOS, fijn: 12 });

/** Emmer die naar boven toe wijder wordt. */
function emmer(bouw: Bouwsel, x: number, z: number, stof: number) {
  const punt = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const binnen = v > 0.7;
    const hoog = binnen ? 0.42 - (v - 0.7) * 0.4 : 0.16 + (v / 0.7) * 0.26;
    const r = v === 0 || v === 1 ? 0.001 : (binnen ? 0.108 : 0.118) + (hoog - 0.42) * 0.12;
    return [x + Math.sin(a) * r, hoog, z + Math.cos(a) * r];
  };
  bouw.lap({ kolommen: 20, rijen: 10, punt, plat: true }, { stof, weeg: LOS, groei: 0 });
}

/** Schoonmaakkar: onderstel, twee emmers, een grote zak in een beugel en een rek met flessen. */
function kar(bouw: Bouwsel) {
  const doos = (midden: V3, maat: V3, stof: number, rond = 0.012, fijn = 14) => blok(bouw, { midden, maat, rond, stof, weeg: LOS, fijn });
  doos([0, 0.13, 0], [0.24, 0.022, 0.38], STOF.donker);
  for (const x of [-0.2, 0.2]) for (const z of [-0.32, 0.32]) wiel(bouw, x, z);
  for (const x of [-0.22, 0.22]) {
    staaf(bouw, [x, 0.13, 0.34], [x, 0.99, 0.37], 0.012, STOF.metaal, LOS);
    staaf(bouw, [x, 0.13, -0.02], [x, 0.93, -0.02], 0.012, STOF.metaal, LOS);
  }
  staaf(bouw, [-0.22, 0.98, 0.43], [0.22, 0.98, 0.43], 0.015, STOF.donker, LOS);
  for (const x of [-0.22, 0.22]) staaf(bouw, [x, 0.98, 0.36], [x, 0.98, 0.44], 0.013, STOF.donker, LOS);
  // De zak hangt achter, het dichtst bij wie duwt.
  doos([0, 0.55, 0.17], [0.2, 0.37, 0.15], STOF.tas, 0.06, 20);
  doos([0, 0.93, 0.17], [0.225, 0.018, 0.175], STOF.koffer, 0.012, 18);
  emmer(bouw, -0.11, -0.2, STOF.koffer);
  emmer(bouw, 0.12, -0.2, STOF.sjaal);
  doos([0, 0.72, -0.08], [0.21, 0.012, 0.06], STOF.metaal, 0.006);
  for (const [x, stof] of [
    [-0.13, STOF.beker],
    [-0.04, STOF.sjaal],
    [0.05, STOF.beker],
  ] as const) {
    doos([x, 0.8, -0.08], [0.03, 0.07, 0.03], stof, 0.018, 10);
    doos([x, 0.89, -0.085], [0.012, 0.025, 0.026], STOF.donker, 0.008, 8);
  }
  dweil(bouw, 0.13, -0.2, LOS, 0.17);
  zakje(bouw, [0, 0.5, 0], 0.5, 0.15, STEEL, STOF.tas);
}

/** Alles wat een schoonmaker vasthoudt of voortduwt. */
export function gereedschap(soort: Exclude<Gereedschap, 'geen'>): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'dweil') {
    dweil(bouw, 0, 0, STEEL);
    dweildoek(bouw, LOS);
  } else if (soort === 'grijper') grijper(bouw);
  else if (soort === 'doek') doek(bouw);
  else kar(bouw);
  return bouw;
}
