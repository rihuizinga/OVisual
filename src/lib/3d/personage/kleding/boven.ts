import { AANLIGGEN, Bouwsel } from '../vorm/bouwsel';
import { blotArm, ROMP } from '../vorm/lijf';
import { rondom } from '../vorm/mantel';
import { weegPand, weegRomp } from '../vorm/skelet';
import { DEEL, STOF } from '../vorm/stof';
import { glij, heuvel, meng, tast, type V3, type Veld } from '../vorm/veld';
import type { Uiterlijk } from '../uiterlijk';
import { FIJN, halshoogte, halsring, mouwen, opStof, romp, type Snit } from './snit';

type Soort = Uiterlijk['kleding']['boven']['soort'];

const RECHT: Snit['wijd'] = (y) => [meng(0.166, 0.158, glij(0.9, 1.2, y)), meng(0.118, 0.106, glij(0.9, 1.2, y))];
const ROK: Snit['wijd'] = (y) => {
  const val = glij(1.06, 0.48, y);
  return [0.128 + 0.115 * val, 0.09 + 0.1 * val];
};

const SNITTEN: Record<Soort, Snit> = {
  shirt: { dik: 0.007, zoom: 0.885, wijd: RECHT, plooien: 1.2 },
  overhemd: { dik: 0.01, zoom: 0.87, wijd: RECHT, plooien: 1.3 },
  overhemdkort: { dik: 0.01, zoom: 0.87, wijd: RECHT, plooien: 1.3 },
  trui: { dik: 0.016, zoom: 0.89, wijd: RECHT, plooien: 0.9, bobbel: (y) => -0.006 * glij(0.945, 0.93, y) },
  coltrui: { dik: 0.012, zoom: 0.9, wijd: RECHT, plooien: 0.8, bobbel: (y) => -0.004 * glij(0.95, 0.935, y) },
  hoodie: { dik: 0.021, zoom: 0.875, wijd: RECHT, plooien: 1.1, bobbel: (y) => -0.009 * glij(0.935, 0.92, y) },
  jurk: { dik: 0.007, zoom: 0.5, wijd: ROK, plooien: 0.4, bobbel: (y, u) => 0.011 * Math.sin(u * 13) * glij(0.98, 0.55, y) },
};

interface Kraag {
  veld: Veld;
  hoog: number;
  breed: number;
  straal: number;
  punt: number;
  gat?: number;
}

/** Omgeslagen boord met twee punten: staat op de stof, vouwt om en valt terug. */
export function kraag(bouw: Bouwsel, stof: number, { veld, hoog, breed, straal, punt: lengte, gat = 0.035 }: Kraag) {
  const N = 32;
  const baan = (i: number) => gat + (i / N) * (1 - 2 * gat);
  const voet = Array.from({ length: N + 1 }, (_, i) => halshoogte(veld, baan(i), straal));
  const vorm =
    (los: number) =>
    (u: number, v: number): V3 => {
      const i = Math.round(u * N);
      const [rx, rz] = rondom(baan(i));
      const voor = glij(0.6, 1, -rz);
      const top = voet[i]! + hoog * (1 - 0.3 * voor);
      const om = Math.max(0, (v - 0.4) / 0.6);
      const uit = straal - 0.004 * Math.min(1, v / 0.4) + (0.003 + breed * om) * glij(0.36, 0.5, v) * (1 + 0.5 * voor) - los;
      const val = v < 0.4 ? meng(voet[i]! - 0.012, top, v / 0.4) : meng(top, voet[i]! - 0.004 - lengte * voor, om);
      // De kraag ligt nooit in de stof.
      const y = v < 0.4 ? val : Math.max(val, halshoogte(veld, baan(i), uit) + 0.003);
      return [rx * uit, y - los * 0.5, 0.022 - (y - 1.45) * 0.1 + rz * uit];
    };
  bouw.lap({ kolommen: N, rijen: 10, punt: vorm(0), plat: true }, { stof, weeg: weegRomp, groei: 0.3 });
  bouw.lap({ kolommen: N, rijen: 10, punt: vorm(0.0025), plat: true, keer: true }, { stof, weeg: weegRomp, groei: 0.3 });
}

/** Knopen op de middenlijn. */
export function knopen(bouw: Bouwsel, veld: ReturnType<typeof romp>, hoogtes: readonly number[], stof: number, dik: number, u0 = 0) {
  for (const y of hoogtes) {
    const [mx, my, mz] = opStof(veld, u0, y, 0.001);
    const punt = (u: number, v: number): V3 => {
      const a = u * Math.PI * 2;
      const r = v < 0.5 ? dik * v * 2 : dik;
      return [mx + Math.sin(a) * r, my + Math.cos(a) * r, mz - (v < 0.5 ? 0.0028 : 0.0028 * (2 - v * 2))];
    };
    bouw.lap({ kolommen: 10, rijen: 4, punt }, { stof, weeg: weegPand, wapper: () => AANLIGGEN.voorop });
  }
}

/** Capuchon die op de rug hangt. */
export function kapOpRug(bouw: Bouwsel, stof: number) {
  const zak = (u: number, v: number): V3 => {
    const t = (u - 0.5) * 2;
    const a = t * 2.35;
    const vol = Math.cos(t * 1.35) ** 0.7;
    const b = v * Math.PI * 2;
    const [dik, zakt] = [0.013 + 0.03 * vol, 0.052 * vol];
    const uit = 0.074 + 0.022 * vol + Math.cos(b) * dik;
    const y = 1.474 - 0.03 * (1 - vol) + Math.sin(b) * (dik * 0.8 + 0.012) - zakt * (0.5 + 0.5 * Math.cos(b)) * 0.9;
    return [Math.sin(a) * uit, y, 0.02 + Math.cos(a) * uit * 1.12];
  };
  bouw.lap(
    { kolommen: 30, rijen: 14, punt: zak, plat: true },
    { stof, weeg: weegRomp, groei: 0.3, ...(stof === STOF.boven && { wapper: () => AANLIGGEN.onderJas }) },
  );
}

/** Koordjes en buidel van een hoodie. */
function hoodie(bouw: Bouwsel, veld: ReturnType<typeof romp>) {
  kapOpRug(bouw, STOF.boven);
  for (const kant of [-1, 1]) {
    const koord = (u: number, v: number): V3 => {
      const y = meng(1.435, 1.3 - kant * 0.012, v);
      const [x, , z] = opStof(veld, kant * 0.045 + 0.004 * Math.sin(v * 5), y, 0.003);
      const a = u * Math.PI * 2;
      const r = v > 0.9 ? 0.0042 : 0.0028;
      return [x + Math.sin(a) * r, y, z - Math.cos(a) * r];
    };
    bouw.lap({ kolommen: 6, rijen: 10, punt: koord }, { stof: STOF.kraag, weeg: weegRomp, wapper: () => AANLIGGEN.voorop });
  }
  const buidel = (u: number, v: number): V3 => {
    const breed = 0.085 + 0.03 * glij(0, 0.75, v);
    const rand = Math.min(u, 1 - u, v, 1 - v) < 0.01 ? -0.004 : 0.0085;
    return opStof(veld, (u - 0.5) * 2 * breed, meng(1.09, 0.945, v), rand);
  };
  bouw.lap({ kolommen: 14, rijen: 8, punt: buidel, plat: true }, { stof: STOF.boven, weeg: weegPand, wapper: () => AANLIGGEN.onderJas });
}

export function bovenstuk(soort: Soort): Bouwsel {
  const bouw = new Bouwsel();
  const veld = romp(bouw, SNITTEN[soort], STOF.boven, FIJN);
  const mouw = { deel: DEEL.mouw };
  if (soort === 'shirt' || soort === 'jurk' || soort === 'overhemdkort') {
    const [wijd, tot] = { shirt: [0.008, 0.2], jurk: [0.008, 0.16], overhemdkort: [0.01, 0.205] }[soort] as [number, number];
    blotArm(bouw, 14, 16);
    mouwen(bouw, { ...mouw, wijd, tot }, STOF.boven, FIJN);
    if (soort !== 'overhemdkort') halsring(bouw, STOF.boven, { veld, straal: 0.0735, dik: 0.0045 });
  } else {
    const wijd = { overhemd: 0.01, trui: 0.014, coltrui: 0.011, hoodie: 0.018 }[soort];
    mouwen(bouw, { ...mouw, wijd, boord: soort !== 'overhemd' }, STOF.boven, FIJN);
  }
  if (soort === 'trui') halsring(bouw, STOF.boven, { veld, straal: 0.0735, dik: 0.0075 });
  if (soort === 'coltrui') {
    halsring(bouw, STOF.boven, { veld, straal: 0.0705, dik: 0.0065, hoog: 0.05 });
    halsring(bouw, STOF.boven, { veld, straal: 0.0755, dik: 0.008, hoog: 0.024 });
  }
  if (soort === 'overhemd' || soort === 'overhemdkort') {
    kraag(bouw, STOF.boven, { veld, hoog: 0.034, breed: 0.017, straal: 0.0695, punt: 0.02 });
    knopen(bouw, veld, [1.4, 1.32, 1.24, 1.16, 1.08, 1.0], STOF.kraag, 0.0045);
  }
  if (soort === 'hoodie') hoodie(bouw, veld);
  return bouw;
}

/** Sjaal: een dikke lus om de hals met een slip voor en een achter. */
export function sjaal(bouw: Bouwsel, deel = 0) {
  const lus = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const a = v * Math.PI * 2;
    const dik = 0.021 + 0.004 * Math.sin(u * 19) + 0.006 * heuvel(u, 0.06, 0.07);
    const uit = 0.088 + Math.cos(a) * dik;
    return [rx * uit * 1.06, meng(1.515, 1.478, (1 - rz) / 2) + Math.sin(a) * dik * 1.45, 0.02 + rz * uit * 1.04];
  };
  bouw.lap({ kolommen: 34, rijen: 12, punt: lus }, { stof: STOF.sjaal, weeg: weegRomp, deel, groei: 0 });
  const slip = (u: number, v: number): V3 => {
    const a = u * Math.PI * 2;
    const y = meng(1.475, 1.12, v);
    // Volgt de borst en de buik; boven komt hij uit de lus.
    const borst = meng(tast(ROMP, [0.045, Math.min(y, 1.4), 0], [0, 0, -1], 0.3) + 0.038, 0.094, glij(1.37, 1.45, y));
    const zij = Math.sin(a);
    // Smal waar de stof uit de lus komt, met een lange plooi in het midden en randen die om het lijf vallen.
    const breed = 0.026 + 0.013 * glij(0, 0.45, v);
    const plooi = 0.006 * Math.cos(zij * 5 + v * 2) - 0.014 * zij * zij;
    const dik = (0.0085 - 0.002 * v) * (v > 0.985 ? 0.5 : 1);
    return [0.04 + 0.016 * v + 0.004 * Math.sin(v * 9) + zij * breed, y, -borst - Math.cos(a) * dik - plooi];
  };
  bouw.lap(
    { kolommen: 18, rijen: 16, punt: slip },
    { stof: STOF.sjaal, weeg: weegRomp, deel, wapper: () => AANLIGGEN.slip },
  );
}
