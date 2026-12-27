import { Bouwsel } from '../vorm/bouwsel';
import { ROMP } from '../vorm/lijf';
import { rondom } from '../vorm/mantel';
import { weegPand, weegRomp } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { glij, meng, smelt, type V3, type Veld } from '../vorm/veld';
import type { Uiterlijk } from '../uiterlijk';
import { kapOpRug, knopen, kraag } from './boven';
import { biesOpMouw, dienstvest, politie, politiemouw, servicelogo, uniform } from './uniform';
import { revers, zakken } from './revers';
import { FIJN, halshoogte, halsring, mouwen, opStof, romp, zuil, type Opening, type Snit } from './snit';

type Soort = Exclude<Uiterlijk['kleding']['jas']['soort'], 'geen'>;

const KORT: Snit['wijd'] = (y) => [meng(0.182, 0.17, glij(0.9, 1.2, y)), meng(0.132, 0.12, glij(0.9, 1.2, y))];
const SMAL: Snit['wijd'] = (y) => [meng(0.176, 0.162, glij(0.9, 1.2, y)), meng(0.126, 0.112, glij(0.9, 1.2, y))];
const LANG: Snit['wijd'] = (y) => {
  const val = glij(1.05, 0.5, y);
  return [0.152 + 0.04 * val, 0.108 + 0.042 * val];
};
const RUIM: Snit['wijd'] = (y) => {
  const val = glij(1.15, 0.66, y);
  return [0.168 + 0.035 * val, 0.12 + 0.036 * val];
};
/** Ronde banen van een gewatteerde jas. */
const baan = (y: number) => 0.015 * Math.sqrt(Math.abs(Math.sin((y - 0.86) * (Math.PI / 0.078))));

const SNITTEN: Record<Exclude<Soort, 'schort'>, Snit> = {
  jack: { dik: 0.029, zoom: 0.885, wijd: KORT },
  winterjas: { dik: 0.029, zoom: 0.82, wijd: KORT, plooien: 0.2, bobbel: baan },
  mantel: { dik: 0.021, zoom: 0.52, wijd: LANG, plooien: 0.5, bobbel: (y, u) => 0.007 * Math.sin(u * 7 + 0.6) * glij(0.95, 0.55, y) },
  blazer: { dik: 0.024, zoom: 0.83, wijd: KORT, plooien: 0.5 },
  dienstblazer: { dik: 0.024, zoom: 0.83, wijd: KORT, plooien: 0.5 },
  politie: { dik: 0.028, zoom: 0.88, wijd: KORT, plooien: 0.3 },
  uniform: { dik: 0.024, zoom: 0.85, wijd: KORT, plooien: 0.35 },
  regenjas: { dik: 0.027, zoom: 0.66, wijd: RUIM, plooien: 0.35 },
  bodywarmer: { dik: 0.028, zoom: 0.87, wijd: KORT, plooien: 0.2, bobbel: (y) => baan(y) * glij(1.36, 1.28, y), mouwloos: true },
  hesje: { dik: 0.028, zoom: 0.86, wijd: KORT, plooien: 0.6, mouwloos: true },
  vest: { dik: 0.021, zoom: 0.85, wijd: SMAL, plooien: 0.8 },
  dienstvest: { dik: 0.023, zoom: 0.875, wijd: SMAL, plooien: 0.35, mouwloos: true, smal: true },
};

/** Schort: een lap van borst tot boven de knie, met een band om de hals en om het middel. */
function schort(bouw: Bouwsel) {
  // Onderaan een rechte lap, op de borst dicht over de dikste trui.
  const veld: Veld = smelt(
    0.03,
    (x, y, z) => ROMP(x, y, z) - 0.027,
    zuil((y) => [0.178 + 0.012 * glij(1.0, 0.6, y), 0.128 + 0.012 * glij(1.0, 0.6, y)], 1.2),
  );
  const lap = (u: number, v: number): V3 => {
    const y = meng(1.3, 0.6, v);
    const breed = meng(0.115, 0.26, glij(1.22, 1.04, y));
    const rand = u === 0 || u === 1 || v === 0 || v === 1 ? 0.002 : 0.007;
    return opStof(veld, (u - 0.5) * 2 * breed, y, rand);
  };
  const opties = { stof: STOF.jas, weeg: weegPand };
  for (const keer of [false, true]) bouw.lap({ kolommen: 20, rijen: 24, punt: lap, plat: true, keer }, opties);
  bouw.lap({ kolommen: 36, rijen: 2, punt: (u, v) => opStof(veld, u, 1.055 - v * 0.024, 0.006) }, opties);
  const zak = (u: number, v: number): V3 => {
    const rand = u < 0.01 || u > 0.99 || v > 0.99 ? 0.004 : 0.012;
    return opStof(veld, (u - 0.5) * 0.24, meng(0.96, 0.82, v), rand);
  };
  bouw.lap({ kolommen: 12, rijen: 6, punt: zak, plat: true }, opties);
  for (const kant of [-1, 1]) {
    const band = (u: number, v: number): V3 => {
      const [x, , z] = opStof(veld, kant * meng(0.108, 0.075, v), Math.min(1.42, meng(1.29, 1.46, v)), 0.006);
      return [x * meng(1, 0.86, v) + (u - 0.5) * 0.022, meng(1.29, 1.475, v), z * meng(1, 0.55, v)];
    };
    bouw.lap({ kolommen: 2, rijen: 8, punt: band, plat: true }, { stof: STOF.jas, weeg: weegRomp });
  }
}

const BLAZER: Opening = (y) => 0.022 + 0.052 * glij(1.12, 1.44, y) + 0.03 * glij(0.98, 0.84, y);

const OPEN: Partial<Record<Soort, Opening>> = {
  jack: (y) => 0.05 + 0.03 * glij(1.2, 1.45, y),
  blazer: BLAZER,
  dienstblazer: BLAZER,
  uniform: (y) => 0.008 + 0.06 * glij(1.16, 1.44, y) + 0.012 * glij(0.95, 0.85, y),
  vest: (y) => 0.02 + 0.05 * glij(1.1, 1.43, y) + 0.012 * glij(0.95, 0.85, y),
  dienstvest: (y) => 0.001 + 0.078 * glij(1.13, 1.43, y) + 0.018 * glij(0.93, 0.87, y),
  mantel: (y) => 0.004 + 0.062 * glij(1.2, 1.45, y) + 0.012 * glij(0.75, 0.52, y),
};

/** Opstaande kraag op de stof, voor open zodra er een opening is. */
function staandeKraag(bouw: Bouwsel, veld: Veld, hoog: number, straal: number, gat: number) {
  const N = 30;
  const baan = (i: number) => gat + (i / N) * (1 - 2 * gat);
  const voet = Array.from({ length: N + 1 }, (_, i) => halshoogte(veld, baan(i), straal));
  const punt = (u: number, v: number): V3 => {
    const i = Math.round(u * N);
    const [rx, rz] = rondom(baan(i));
    const op = Math.min(1, v * 2, (1 - v) * 2);
    const uit = straal + (v <= 0.5 ? 0.007 : -0.005) * Math.min(1, op * 3) + 0.003 * op;
    const y = voet[i]! - 0.01 + (hoog + 0.01) * Math.sin((Math.min(1, op * 1.05) * Math.PI) / 2);
    return [rx * uit, y, 0.022 - (y - 1.45) * 0.1 + rz * uit];
  };
  bouw.lap({ kolommen: N, rijen: 12, punt, plat: true }, { stof: STOF.jas, weeg: weegRomp, groei: 0.3 });
}

/** Strepen die licht terugkaatsen op een werkhesje. */
function banden(bouw: Bouwsel, veld: ReturnType<typeof romp>) {
  for (const y of [1.17, 1.02]) {
    bouw.lap({ kolommen: 36, rijen: 3, punt: (u, v) => opStof(veld, u, y - v * 0.045, 0.0025) }, { stof: STOF.metaal, weeg: weegPand });
  }
}

const rits = (bouw: Bouwsel, veld: ReturnType<typeof romp>, boven: number, onder: number) =>
  bouw.lap(
    {
      kolommen: 4,
      rijen: 26,
      plat: true,
      punt: (u, v) => opStof(veld, (u - 0.5) * 0.022, meng(boven, onder, v), u === 0 || u === 1 ? -0.001 : 0.005),
    },
    { stof: STOF.jas, weeg: weegPand },
  );

const MOUWSTOF: Partial<Record<Soort, (langs: number) => number>> = { uniform: biesOpMouw, politie: politiemouw };
const MOUWWIJDTE = { jack: 0.022, winterjas: 0.022, mantel: 0.022 };

export function jas(soort: Soort): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'schort') {
    schort(bouw);
    return bouw;
  }
  const opening = OPEN[soort];
  const veld = romp(bouw, SNITTEN[soort], STOF.jas, FIJN, { opening });
  if (soort !== 'hesje' && soort !== 'bodywarmer' && soort !== 'dienstvest') {
    const wijd = { ...MOUWWIJDTE, regenjas: 0.021, blazer: 0.018, dienstblazer: 0.018, politie: 0.02, uniform: 0.016, vest: 0.016 }[soort];
    const bobbel =
      soort === 'winterjas' ? (langs: number) => 0.012 * Math.sqrt(Math.abs(Math.sin(langs * (Math.PI / 0.078)))) : undefined;
    const boord = soort === 'jack' || soort === 'vest';
    mouwen(bouw, { wijd, boord, bobbel, tot: 0.555 }, MOUWSTOF[soort] ?? STOF.jas, FIJN);
  }
  if (soort === 'jack') {
    staandeKraag(bouw, veld, 0.03, 0.084, 0.085);
    zakken(bouw, veld, 1.06, 0.96);
  }
  if (soort === 'regenjas') {
    staandeKraag(bouw, veld, 0.034, 0.084, 0.02);
    kapOpRug(bouw, STOF.jas);
    rits(bouw, veld, 1.43, 0.7);
    zakken(bouw, veld, 1.0, 0.88);
  }
  if (soort === 'bodywarmer') {
    staandeKraag(bouw, veld, 0.046, 0.084, 0.006);
    rits(bouw, veld, 1.43, 0.89);
  }
  if (soort === 'winterjas') {
    staandeKraag(bouw, veld, 0.056, 0.084, 0.006);
    rits(bouw, veld, 1.43, 0.84);
  }
  if (soort === 'politie') {
    staandeKraag(bouw, veld, 0.04, 0.084, 0.02);
    rits(bouw, veld, 1.43, 0.9);
    zakken(bouw, veld, 1.04, 0.95);
    politie(bouw, veld);
  }
  if (soort === 'mantel' || soort === 'blazer' || soort === 'dienstblazer') {
    revers(bouw, veld, opening!, soort === 'mantel' ? 1.2 : 1.12, soort === 'mantel' ? 0.075 : 0.06);
    kraag(bouw, STOF.jas, { veld, hoog: 0.03, breed: 0.032, straal: 0.081, punt: 0.0, gat: 0.075 });
    zakken(bouw, veld, 1.0, 0.9);
    knopen(bouw, veld, soort === 'mantel' ? [1.17, 1.05] : [1.07], STOF.donker, 0.011, 0.012);
  }
  if (soort === 'dienstblazer') servicelogo(bouw, veld);
  if (soort === 'uniform') uniform(bouw, veld, opening!);
  if (soort === 'dienstvest') dienstvest(bouw, veld);
  if (soort === 'vest') knopen(bouw, veld, [1.12, 1.05, 0.98, 0.91], STOF.donker, 0.008, 0.028);
  if (soort === 'hesje') {
    halsring(bouw, STOF.jas, { veld, straal: 0.088, dik: 0.006 });
    banden(bouw, veld);
    rits(bouw, veld, 1.43, 0.88);
  }
  return bouw;
}
