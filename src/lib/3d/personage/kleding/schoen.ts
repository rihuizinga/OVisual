import { Bouwsel } from '../vorm/bouwsel';
import { rondom } from '../vorm/mantel';
import { ENKEL_Y, HEUP, weegVoet } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { glij, meng, smelt, staaf, tast, ellips, type V3, type Veld } from '../vorm/veld';
import type { Uiterlijk } from '../uiterlijk';

type Soort = Uiterlijk['kleding']['schoenen']['soort'];
const X = HEUP[0];
const [HIEL, TEEN] = [0.066, -0.202];

interface Schoen {
  zool: number;
  hak: number;
  schacht: number;
  neus: number;
  dik: number;
}
const SCHOENEN: Record<Soort, Schoen> = {
  sneakers: { zool: 0.026, hak: 0.004, schacht: 0.085, neus: 0.036, dik: 0.004 },
  nette: { zool: 0.012, hak: 0.012, schacht: 0.075, neus: 0.028, dik: 0 },
  laarzen: { zool: 0.02, hak: 0.012, schacht: 0.36, neus: 0.036, dik: 0.004 },
  enkellaarsjes: { zool: 0.018, hak: 0.018, schacht: 0.15, neus: 0.033, dik: 0.002 },
};

/** Halve breedte van de zool langs de voet; de binnenkant is rechter dan de buitenkant. */
function zoolrand(t: number, dik: number): V3 {
  const a = t * Math.PI * 2;
  const langs = (1 - Math.cos(a)) / 2;
  const z = meng(TEEN - dik, HIEL + dik, langs);
  const vorm = Math.sqrt(Math.max(0, 1 - (langs * 2 - 1) ** 6));
  const breed = meng(0.043, 0.033, glij(0.3, 0.75, langs)) + dik;
  const kant = Math.sin(a) > 0 ? 1.08 : 0.88;
  return [X + Math.sign(Math.sin(a)) * breed * vorm * kant * Math.min(1, Math.abs(Math.sin(a)) * 2.2), 0, z];
}

function zool(bouw: Bouwsel, { zool: dik, hak, dik: rand }: Schoen, kolommen: number) {
  const punt = (u: number, v: number): V3 => {
    const [x, , z] = zoolrand(u, rand + (v > 0.3 && v < 0.7 ? 0.002 : 0));
    const achter = glij(-0.01, 0.015, z);
    const boven = dik + hak * achter + 0.006 * glij(-0.13, -0.2, z);
    const holte = hak > 0.008 ? hak * 0.7 * glij(0.0, -0.02, z) * glij(-0.075, -0.05, z) : 0;
    const spring = 0.008 * glij(-0.16, -0.21, z) + holte;
    const stand = [0, 0, 0.35, 1, 1][Math.round(v * 4)]!;
    const binnen = v === 0 || v === 1 ? 0.02 : 1;
    return [X + (x - X) * binnen, meng(spring, boven, stand), -0.066 + (z + 0.066) * binnen];
  };
  bouw.lap({ kolommen, rijen: 4, punt }, { stof: STOF.zool, weeg: weegVoet, beide: true, groei: 0 });
}

function schoenveld({ zool: dik, neus, schacht, dik: rand }: Schoen): Veld {
  const top = Math.min(ENKEL_Y + 0.06, Math.max(ENKEL_Y - 0.028, schacht - 0.03));
  return smelt(
    0.035,
    ellips([X, dik + 0.022, 0.018], [0.035 + rand, 0.052, 0.047 + rand]),
    ellips([X, dik + neus * 0.35, -0.128], [0.043 + rand, neus + rand, 0.07 + rand]),
    staaf([X, dik + 0.045, 0.004], [X, dik + 0.02, -0.12], 0.034 + rand, 0.026 + rand),
    staaf([X, ENKEL_Y - 0.03, 0.01], [X, top, 0.008], 0.041 + rand, 0.043 + rand),
  );
}

/** Bovenwerk: een stolp over de voet, met de schacht erboven. */
function leer(bouw: Bouwsel, schoen: Schoen, kolommen: number, rijen: number) {
  const veld = schoenveld(schoen);
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    // Van de wreef naar de zool: eerst schuin omhoog, dan steeds vlakker.
    const hoek = meng(1.05, -0.32, v);
    const r: V3 = [rx * Math.cos(hoek), Math.sin(hoek), rz * Math.cos(hoek)];
    const van: V3 = [X, schoen.zool + 0.018, -0.055];
    const t = tast(veld, van, r, 0.24);
    // Een lage schoen houdt op onder de enkel; het been zelf steekt er los uit.
    const boven = schoen.schacht < 0.1 ? schoen.schacht + 0.006 * rz : 1;
    return [van[0] + r[0] * t, Math.min(boven, Math.max(schoen.zool - 0.004, van[1] + r[1] * t)), van[2] + r[2] * t];
  };
  bouw.lap({ kolommen, rijen, punt }, { stof: STOF.schoen, weeg: weegVoet, beide: true, groei: 0 });
  const hoog = schoen.schacht;
  const been = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const terug = v > 0.8;
    const y = terug ? hoog - (v - 0.8) * 0.12 : meng(schoen.zool + 0.03, hoog, v / 0.8);
    const wijd = 0.043 + schoen.dik + 0.02 * glij(0.12, 0.3, y) + 0.004 * glij(hoog - 0.03, hoog, y) - (terug ? 0.008 : 0);
    const kuit = 0.013 * glij(0.15, 0.32, y);
    return [X + rx * wijd, y - 0.012 * rz * (hoog < 0.1 ? -0.6 : 0.3), 0.012 + kuit + rz * wijd * 1.12];
  };
  const hoogrijen = hoog > 0.2 ? 16 : 8;
  bouw.lap({ kolommen, rijen: hoogrijen, punt: been }, { stof: STOF.schoen, weeg: weegVoet, beide: true, groei: 0.3 });
}

/** Veters en een witte neus maken een sneaker herkenbaar. */
function veters(bouw: Bouwsel, schoen: Schoen) {
  const veld = schoenveld(schoen);
  for (let i = 0; i < 5; i++) {
    const midden = -0.045 - i * 0.017;
    const punt = (u: number, v: number): V3 => {
      const dwars = (v - 0.5) * 0.044;
      const a = u * Math.PI * 2;
      const z = midden + Math.cos(a) * 0.0034 + Math.abs(dwars) * 0.15;
      const t = tast(veld, [X + dwars * 0.6, schoen.zool + 0.01, z], [0, 1, 0], 0.14);
      return [X + dwars, schoen.zool + 0.01 + t + Math.sin(a) * 0.0028 + 0.001, z];
    };
    bouw.lap({ kolommen: 5, rijen: 4, punt }, { stof: STOF.zool, weeg: weegVoet, beide: true, groei: 0 });
  }
}

export function schoen(soort: Soort): Bouwsel {
  const bouw = new Bouwsel();
  const vorm = SCHOENEN[soort];
  zool(bouw, vorm, 26);
  leer(bouw, vorm, 24, 12);
  if (soort === 'sneakers') veters(bouw, vorm);
  return bouw;
}

/** Schoen voor verderop: alleen de omtrek. */
export function groveSchoen(bouw: Bouwsel) {
  zool(bouw, { ...SCHOENEN.sneakers, zool: 0.03 }, 6);
  const veld = schoenveld(SCHOENEN.sneakers);
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const hoek = meng(1.3, -0.1, v);
    const van: V3 = [X, 0.045, -0.045];
    const r: V3 = [rx * Math.cos(hoek), Math.sin(hoek), rz * Math.cos(hoek)];
    const t = tast(veld, van, r, 0.24);
    return [van[0] + r[0] * t, van[1] + r[1] * t, van[2] + r[2] * t];
  };
  bouw.lap({ kolommen: 7, rijen: 3, punt }, { stof: STOF.schoen, weeg: weegVoet, beide: true, groei: 0 });
}
