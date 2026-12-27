import { Bouwsel } from '../vorm/bouwsel';
import { rondom } from '../vorm/mantel';
import { BOT, vast } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { streng } from '../vorm/streng';
import { meng, type V3 } from '../vorm/veld';

/** Wat een beeld vasthoudt staat al op zijn plek in de wereld; het bot doet er dan niet toe. */
const AF = { stof: STOF.metaal, weeg: vast(BOT.bekken) };

/** Rechte staaf van a naar b, met een dikte langs de lengte. */
const staaf = (bouw: Bouwsel, a: V3, b: V3, dik: (t: number) => number, rond = 5, rijen = 1) =>
  streng(bouw, (t) => [meng(a[0], b[0], t), meng(a[1], b[1], t), meng(a[2], b[2], t)], dik, [rond, rijen], AF);

/** Lange staf die op de grond staat, met een speerpunt boven het hoofd. */
export function staf([x, , z]: V3): Bouwsel {
  const bouw = new Bouwsel();
  staaf(bouw, [x, 0, z], [x, 2.16, z], () => 0.017, 6);
  // Een blad is plat: breed opzij en dun naar voren.
  const blad = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const breed = [0.004, 0.024, 0.052, 0.036, 0.002][Math.round(v * 4)]!;
    return [x + rx * breed, 2.12 + 0.3 * v, z + rz * Math.min(breed, 0.014)];
  };
  bouw.lap({ kolommen: 6, rijen: 4, punt: blad }, AF);
  return bouw;
}

/** Zwaard recht omhoog vanuit de hand, met een dwarsstang en een knop eronder. */
export function zwaard([x, y, z]: V3): Bouwsel {
  const bouw = new Bouwsel();
  const lemmet = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const breed = v === 1 ? 0.002 : 0.03 - 0.008 * v;
    return [x + rx * breed, y + 0.07 + 0.8 * (v < 1 ? v * 1.3 : 1), z + rz * breed * 0.35];
  };
  bouw.lap({ kolommen: 4, rijen: 3, punt: lemmet }, AF);
  staaf(bouw, [x - 0.12, y + 0.068, z], [x + 0.12, y + 0.068, z], () => 0.014);
  staaf(bouw, [x, y - 0.09, z], [x, y + 0.08, z], (t) => (t < 0.2 ? 0.026 : 0.015), 6, 3);
  return bouw;
}

/** Weegschaal aan de hand: een balk met twee schalen aan drie koorden, precies in evenwicht. */
export function weegschaal([x, y, z]: V3): Bouwsel {
  const bouw = new Bouwsel();
  const [half, balk, diep] = [0.19, y - 0.07, y - 0.4];
  staaf(bouw, [x, y + 0.03, z], [x, balk - 0.02, z], () => 0.009, 4);
  staaf(bouw, [x - half, balk, z], [x + half, balk, z], (t) => 0.009 + 0.007 * (1 - Math.abs(t * 2 - 1)), 5, 4);
  for (const kant of [-1, 1]) {
    const mx = x + kant * half;
    const schaal = (u: number, v: number): V3 => {
      const [rx, rz] = rondom(u);
      const [straal, zakt] = [[0.004, 0], [0.088, 0], [0.092, 0.006], [0.06, 0.034], [0.004, 0.044]][Math.round(v * 4)]!;
      return [mx + rx * straal!, diep - zakt!, z + rz * straal!];
    };
    bouw.lap({ kolommen: 10, rijen: 4, punt: schaal }, AF);
    for (const u of [0, 1 / 3, 2 / 3]) {
      const [rx, rz] = rondom(u);
      staaf(bouw, [mx, balk, z], [mx + rx * 0.084, diep, z + rz * 0.084], () => 0.0035, 3);
    }
  }
  return bouw;
}
