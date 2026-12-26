import type { Uiterlijk } from '../uiterlijk';
import type { Bouwsel } from './bouwsel';
import { HOOFD, SCHEDELVELD } from './hoofd';
import { BOT, vast } from './skelet';
import { STOF } from './stof';
import { streng } from './streng';
import { glij, meng, tast, type V3 } from './veld';

type Haarsoort = Uiterlijk['haar']['soort'];

function knot(bouw: Bouwsel, [x, y, z]: V3, maat: number, beide = false) {
  const punt = (u: number, v: number): V3 => {
    const [a, b] = [u * Math.PI * 2, v * Math.PI];
    const r = maat + 0.0032 * Math.sin(a * 3 + b * 6);
    return [x + Math.sin(b) * Math.cos(a) * r, y + Math.sin(b) * Math.sin(a) * r * 0.95, z + Math.cos(b) * r * 0.86];
  };
  bouw.lap({ kolommen: 22, rijen: 16, punt }, { stof: STOF.haar, weeg: vast(BOT.hoofd), groei: 0, beide });
}

/** Dikke strengen van oor tot oor, in twee lagen die over elkaar vallen. */
function dreads(bouw: Bouwsel) {
  for (const [laag, aantal] of [21, 17].entries()) {
    for (let i = 0; i < aantal; i++) {
      const hoek = meng(1.32, 2 * Math.PI - 1.32, (i + 0.5) / aantal);
      const eigen = Math.sin(i * 12.9 + laag * 4.1);
      const naarAchter = glij(2, 3.1, Math.min(hoek, 2 * Math.PI - hoek));
      const [van, tot] = [laag ? 1.76 : 1.7, 1.455 + 0.03 * eigen + laag * 0.03 - 0.04 * naarAchter];
      const [rx, rz] = [Math.sin(hoek), -Math.cos(hoek)];
      const lijn = (t: number): V3 => {
        const y = meng(van, tot, t);
        // Onder het breedste punt van het hoofd hangt de streng recht naar beneden.
        const schedel = tast(SCHEDELVELD, [0, Math.max(y, HOOFD[1] - 0.005), 0.012], [rx, 0, rz], 0.17);
        // De punten vallen over een kraag heen in plaats van erin.
        const overKraag = 0.024 * glij(1.6, 1.49, y);
        const ver = schedel + meng(-0.006, 0.007 + laag * 0.011, glij(0, 0.3, t)) + overKraag;
        const slinger = 0.004 * Math.sin(t * 9 + eigen * 5);
        return [rx * ver + slinger * rz, y, 0.012 + rz * ver - slinger * rx];
      };
      streng(bouw, lijn, (t) => (0.0106 + 0.0012 * Math.sin(t * 40 + eigen * 9)) * Math.sqrt(Math.max(0.05, 1 - t ** 14)), [6, 13]);
    }
  }
}

const spits = (t: number, vanaf = 0.75) =>
  Math.sqrt(Math.max(0.002, 1 - Math.max(0, (t - vanaf) / (1 - vanaf)) ** 2)) * glij(-0.03, 0.05, t);

/** Wat los van de kap zit: staart, knot, vlechten en dreads. */
export function losHaar(bouw: Bouwsel, soort: Haarsoort) {
  if (soort === 'staart') {
    streng(
      bouw,
      (t) => [
        0.006 * Math.sin(t * 5),
        1.715 + 0.03 * Math.sin(t * 2.6) - 0.3 * t ** 1.35,
        0.108 + 0.075 * Math.sin(Math.min(1, t * 1.5) * 1.7) - 0.018 * t,
      ],
      (t, h) => (0.019 + 0.013 * Math.sin(Math.min(1, t * 1.25) * Math.PI)) * spits(t, 0.55) + 0.0014 * Math.sin(h * 7),
      [18, 22],
    );
    streng(
      bouw,
      (t) => [0, 1.722 - t * 0.012, 0.106 + t * 0.016],
      () => 0.0215,
      [14, 3],
      { stof: STOF.donker },
    );
  }
  if (soort === 'knot') knot(bouw, [0, 1.742, 0.105], 0.036);
  if (soort === 'dubbeleknot') knot(bouw, [0.066, 1.762, 0.03], 0.034, true);
  if (soort === 'dreads') dreads(bouw);
  if (soort === 'vlechten') {
    const lijn = (t: number): V3 => [0.075 + 0.018 * Math.sin(t * 2.2) + 0.004 * t, 1.625 - 0.29 * t, 0.05 - 0.135 * glij(0.22, 0.75, t)];
    streng(
      bouw,
      lijn,
      (t, h) => (0.0155 - 0.0045 * t) * spits(t, 0.93) * (0.82 + 0.26 * Math.abs(Math.sin(t * 30 + Math.sin(h) * 1.1))),
      [12, 44],
      { beide: true },
    );
    streng(
      bouw,
      (t) => lijn(0.9 + t * 0.03),
      () => 0.0125,
      [10, 3],
      { stof: STOF.band, beide: true },
    );
  }
}
