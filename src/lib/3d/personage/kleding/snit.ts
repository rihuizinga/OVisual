import { Bouwsel } from '../vorm/bouwsel';
import { LIJF, ROMP } from '../vorm/lijf';
import { armkoker, omhul, rondom, verloop } from '../vorm/mantel';
import { BOVENARM, metSchouders, ONDERARM, plekOpArm, weegArm, weegPand, weegRomp } from '../vorm/skelet';
import { glij, heuvel, meng, smelt, spiegel, staaf, tast, type V3, type Veld } from '../vorm/veld';

/** Hoeveel vakjes een vorm krijgt: dichtbij fijn, verderop grof. */
export interface Fijnheid {
  rond: number;
  hoog: number;
}
export const FIJN: Fijnheid = { rond: 32, hoog: 22 };

/** Ovale koker die recht naar beneden valt; `wijd` geeft breedte en diepte op elke hoogte. */
export const zuil =
  (wijd: (y: number) => readonly [number, number], top: number): Veld =>
  (x, y, z) => {
    const [a, b] = wijd(y);
    const ver = (Math.hypot(x / a, (z - 0.006) / b) - 1) * Math.min(a, b);
    return Math.max(ver, y - top);
  };

/** Plooien: rond het middel waar stof opbolt, en lange banen naar beneden. */
const plooi = (x: number, y: number, z: number, sterk: number) => {
  const hoek = Math.atan2(x, -z);
  const middel = Math.sin(y * 95 + Math.sin(hoek * 2 + 0.7) * 2.6) * heuvel(y, 1.04, 0.07);
  const oksel = Math.sin(y * 70 - Math.abs(x) * 60) * heuvel(y, 1.28, 0.05) * glij(0.08, 0.15, Math.abs(x));
  return (middel * 0.0034 + oksel * 0.0028) * sterk;
};

export interface Snit {
  /** Hoe ver de stof van het lijf af zit. */
  dik: number;
  /** Hoogte van de zoom. */
  zoom: number;
  wijd: (y: number) => readonly [number, number];
  plooien?: number;
  /** Extra dikte op een plek, zoals stiksels van een gewatteerde jas. */
  bobbel?: (y: number, u: number) => number;
  /** Zonder mouwen, zoals een hesje. */
  mouwloos?: boolean;
  /** Armsgat dichter bij de hals, zoals bij een net vest. */
  smal?: boolean;
}

/** Begin van de mouw: romp en mouw lopen hier door elkaar, dus er is geen naad te zien. */
const schouders = (dik: number) => spiegel(staaf(plekOpArm(-0.005), plekOpArm(0.03), 0.044 + dik, 0.03 + dik * 0.6));

export const rompveld = ({ dik, wijd, plooien = 1, bobbel, mouwloos, smal }: Snit): Veld => {
  const lijf = smelt(0.04, (x, y, z) => ROMP(x, y, z) - dik, zuil(wijd, 1.24));
  const armsgat = smal ? staaf(plekOpArm(-0.035), plekOpArm(-0.022), 0.05) : staaf(plekOpArm(-0.01), plekOpArm(0.006), 0.054 + dik * 0.3);
  const vorm = smelt(0.035, lijf, mouwloos ? spiegel(armsgat) : schouders(dik * 0.8));
  return (x, y, z) => vorm(x, y, z) - plooi(x, y, z, plooien) - (bobbel?.(y, Math.atan2(x, -z)) ?? 0);
};

const DIKTE = 0.007;

/** Vouwt de laatste twee rijen naar binnen, zodat een zoom dikte heeft. */
function metZoom(punt: (u: number, v: number) => V3, rijen: number, diep = 0.045) {
  return (u: number, v: number): V3 => {
    const rij = Math.round(v * rijen);
    const recht = rijen - 2;
    if (rij <= recht) return punt(u, rij / recht);
    const [x, y, z] = punt(u, 1);
    const r = Math.hypot(x, z) || 1;
    const in_ = 1 - (rij === rijen - 1 ? DIKTE * 0.7 : DIKTE * 2.2) / r;
    return [x * in_, rij === rijen - 1 ? y - 0.004 : y + diep, z * in_];
  };
}

/** Binnenkant van een wijde zoom: zonder voering kijk je bij iemand die zit dwars door de stof heen. */
export function voering(bouw: Bouwsel, punt: (u: number, v: number) => V3, stof: number, zoom: number, rond: number) {
  const binnen = (u: number, v: number): V3 => {
    const [x, y, z] = punt(u, 1 - v * 0.62);
    return [x * 0.955, y + 0.004, z * 0.955];
  };
  bouw.lap(
    { kolommen: rond, rijen: 6, punt: binnen, keer: true },
    { stof, weeg: weegPand, groei: 1, wapper: ([, y]) => glij(1.0, zoom, y) },
  );
}

/** Halve opening aan de voorkant, in delen van een hele ronde, op elke hoogte. */
export type Opening = (y: number) => number;

/** Romp van een trui, jas of jurk. Met een opening zie je wat eronder zit. */
export function romp(
  bouw: Bouwsel,
  snit: Snit,
  stof: number,
  { rond, hoog }: Fijnheid,
  extra: { opening?: Opening; deel?: number } = {},
) {
  const veld = rompveld(snit);
  const lang = snit.zoom < 0.8;
  const punt = omhul({ veld, midden: [0, 1.32, 0.012], tot: snit.zoom, koepel: lang ? 0.24 : 0.36, top: 0.94, ver: 0.45 });
  const rijen = hoog + (lang ? 6 : 0);
  const { opening, deel } = extra;
  const afwerking = {
    stof,
    deel,
    weeg: metSchouders(weegPand),
    buurt: LIJF,
    wapper: ([, y]: V3) => glij(1.0, 0.55, y) * (lang ? 1 : 0.5),
  };
  if (lang) voering(bouw, punt, stof, 0.55, Math.round(rond / 1.5));
  if (!opening) {
    bouw.lap({ kolommen: rond, rijen, punt: metZoom(punt, rijen) }, afwerking);
    return veld;
  }
  const rand = metZoom((u, v) => {
    const y = punt(0.02, v)[1];
    const gat = opening(y);
    // De buitenste kolommen slaan om naar binnen: zo heeft de voorkant een dikke rand.
    const i = Math.round(u * rond);
    const binnen = i === 0 || i === rond;
    const t = Math.min(1, Math.max(0, (i - 1) / (rond - 2)));
    const [x, py, z] = punt(gat + (1 - 2 * gat) * t, v);
    const k = binnen ? 1 - 0.011 / (Math.hypot(x, z) || 1) : 1;
    return [x * k, py, z * k];
  }, rijen);
  bouw.lap({ kolommen: rond, rijen, punt: rand, plat: true }, afwerking);
  return veld;
}

/** Plek op de stof, recht vanaf de as in richting u op hoogte y, `los` meter erboven. */
export const opStof = (veld: Veld, u: number, y: number, los_: number): V3 => {
  const [rx, rz] = rondom(((u % 1) + 1) % 1);
  const t = tast(veld, [0, y, 0.012], [rx, 0, rz], 0.45) + los_;
  return [rx * t, y, 0.012 + rz * t];
};

export interface Mouw {
  /** Ruimte om de arm. */
  wijd: number;
  tot?: number;
  boord?: boolean;
  deel?: number;
  bobbel?: (langs: number) => number;
}

const ARMMAAT = [
  [-0.05, 0.049],
  [0.0, 0.05],
  [0.05, 0.05],
  [0.12, 0.049],
  [0.28, 0.043],
  [0.36, 0.0425],
  [0.5, 0.033],
  [0.56, 0.031],
] as const;

export function mouwen(
  bouw: Bouwsel,
  { wijd, deel = 0, tot = BOVENARM + ONDERARM + 0.012, boord = false, bobbel }: Mouw,
  stof: number | ((langs: number) => number),
  fijn: Fijnheid,
) {
  const hoogte = 0.042 + wijd * 0.9;
  const van = 0.012 - hoogte;
  const rijen = Math.round(fijn.hoog * 0.95);
  const kort = tot < 0.4;
  const straal = (langs: number, u: number) => {
    const kreukel = Math.sin(langs * 118 + Math.sin(u * Math.PI * 2) * 1.8);
    const kreuk = kreukel * (0.0026 * heuvel(langs, BOVENARM, 0.075) + 0.0018 * heuvel(langs, tot - 0.07, 0.05)) * (0.4 + wijd * 40);
    const boordje = boord ? -wijd * 0.72 * glij(tot - 0.055, tot - 0.045, langs) : 0;
    const klok = kort ? 0.007 * glij(0.05, tot, langs) : 0;
    return (
      verloop(ARMMAAT, langs) +
      wijd * (1 - 0.62 * glij(0.3, tot, langs) * (kort ? 0 : 1)) +
      kreuk +
      boordje +
      klok +
      (bobbel?.(langs) ?? 0)
    );
  };
  const recht = rijen - 2;
  const langsBij = (rij: number) => (rij <= recht ? meng(van, tot, (rij / recht) ** 1.3) : rij === rijen - 1 ? tot + 0.002 : tot - 0.03);
  const punt = (u: number, v: number): V3 => {
    const rij = Math.round(v * rijen);
    const langs = langsBij(rij);
    // Bij een slank iemand krimpt de buitenkant en groeit de binnenkant; een korte mouw heeft daar ruimte voor nodig.
    const smal = rij <= recht ? 0 : rij === rijen - 1 ? (kort ? 0.013 : 0.004) : kort ? 0.024 : 0.009;
    // Een ronde kop over de schouder; de romp verdwijnt daar vloeiend in.
    const kop = Math.sqrt(Math.max(0.002, 1 - (Math.max(0, 0.012 - langs) / hoogte) ** 2));
    return armkoker(langs, langs, (l, h) => (straal(l, h) - smal) * kop)(u, 0);
  };
  bouw.lap(
    { kolommen: Math.round(fijn.rond * 0.45), rijen, punt },
    {
      stof: typeof stof === 'number' ? stof : (_, v) => stof(langsBij(Math.round(v * rijen))),
      deel,
      weeg: weegArm,
      buurt: LIJF,
      beide: true,
      groei: 0.7,
    },
  );
}

/** Hoogte van de stof op `uit` meter van de hals: daar begint een kraag. */
export function halshoogte(veld: Veld, u: number, uit: number): number {
  const [rx, rz] = rondom(u);
  return 1.22 + tast(veld, [rx * uit, 1.22, 0.022 + rz * uit], [0, 1, 0], 0.4);
}

interface Halsring {
  veld: Veld;
  straal: number;
  dik: number;
  hoog?: number;
}

/** Ronde rand om de hals, op de stof; `hoog` maakt er een col van. */
export function halsring(bouw: Bouwsel, stof: number, { veld, straal, dik, hoog = 0 }: Halsring, rond = 30) {
  const voet = Array.from({ length: rond + 1 }, (_, i) => halshoogte(veld, i / rond, straal));
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const a = v * Math.PI * 2;
    const op = Math.sin(a) * 0.5 + 0.5;
    const uit = straal + Math.cos(a) * dik - op * hoog * 0.12;
    const y = voet[Math.round(u * rond)]! - dik * 0.7 + 0.004 * rx * rx + op * (dik * 1.9 + hoog);
    return [rx * uit, y, 0.022 - op * hoog * 0.14 + rz * uit];
  };
  bouw.lap({ kolommen: rond, rijen: 10, punt }, { stof, weeg: weegRomp, groei: 0.3 });
}
