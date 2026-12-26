import type { Ondergrond } from '../typen';
import {
  band, drukPlat, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, sinus, witteRuis, zacht, type Golf, type Toeval,
} from './dsp';

/** Eerste drie klankkleuren van een klinker, in hertz. */
const KLINKERS = [[730, 1090, 2440], [570, 840, 2410], [400, 1900, 2550], [300, 870, 2240], [500, 1500, 2500]] as const;
export const AANTAL_BABBELS = KLINKERS.length;

/** Een stem die niets zegt: lettergrepen met een klinker, een toon die zakt en af en toe stilte. */
function voegPraterToe(golf: Golf, rate: number, toeval: Toeval) {
  const grondtoon = toeval() < 0.5 ? 95 + toeval() * 45 : 170 + toeval() * 60;
  const sterkte = 0.35 + toeval() * 0.65;
  let i = Math.floor(toeval() * rate * 0.5);
  while (i < golf.length) {
    const grepen = 4 + Math.floor(toeval() * 9);
    for (let g = 0; g < grepen && i < golf.length; g++) {
      const duur = 0.11 + toeval() * 0.13;
      const hz = grondtoon * (1.12 - (0.25 * g) / grepen + toeval() * 0.08);
      const vormen = KLINKERS[Math.floor(toeval() * KLINKERS.length)]!.map((f, k) => band(f * (0.95 + toeval() * 0.1), rate, 5 + k * 2));
      const aantal = Math.floor(duur * rate);
      for (let k = 0; k < aantal && i < golf.length; k++, i++) {
        const fase = ((k / rate) * hz) % 1;
        const bron = (1 - 2 * fase) * 0.8 + (toeval() - 0.5) * 0.25;
        const omhulling = zacht(0, 0.3, k / aantal) * zacht(1, 0.5, k / aantal);
        golf[i]! += (vormen[0]!(bron) + vormen[1]!(bron) * 0.6 + vormen[2]!(bron) * 0.25) * omhulling * sterkte;
      }
    }
    i += Math.floor((0.25 + toeval() * 1.3) * rate);
  }
}

/** Geroezemoes van zoveel mensen tegelijk. Je herkent stemmen, geen woorden. */
export function geroezemoes(rate: number, praters: number, sec = 9): Golf {
  const toeval = maakToeval(praters * 97 + 5);
  const golf = maakGolf(sec, rate, () => 0);
  for (let p = 0; p < praters; p++) voegPraterToe(golf, rate, toeval);
  const dof = laagdoor(2600, rate);
  for (let i = 0; i < golf.length; i++) golf[i] = dof(golf[i]!);
  return opSterkte(drukPlat(maakLus(golf, rate, 0.5)), 0.1);
}

const LOOPKLANK: Record<Ondergrond, { hak: number; tik: number; tikHz: number; bonk: number; na: number; korrel?: number }> = {
  steen: { hak: 900, tik: 0.5, tikHz: 2100, bonk: 0.7, na: 0.014 },
  // Kleine stenen met zand ertussen: korter en holler dan een plaat, en het knispert een beetje.
  klinker: { hak: 1050, tik: 0.6, tikHz: 2350, bonk: 0.6, na: 0.016, korrel: 0.22 },
  tegel: { hak: 1300, tik: 0.7, tikHz: 2700, bonk: 0.5, na: 0.018 },
  metaal: { hak: 700, tik: 0.6, tikHz: 1700, bonk: 0.8, na: 0.03 },
  tapijt: { hak: 380, tik: 0.12, tikHz: 1000, bonk: 0.9, na: 0.012 },
  asfalt: { hak: 780, tik: 0.42, tikHz: 1700, bonk: 0.85, na: 0.013 },
  hout: { hak: 520, tik: 0.5, tikHz: 1300, bonk: 1.5, na: 0.026 },
  gras: { hak: 700, tik: 0.3, tikHz: 2600, bonk: 0.5, na: 0.03, korrel: 0.35 },
  grind: { hak: 1500, tik: 0.7, tikHz: 2900, bonk: 0.4, na: 0.035, korrel: 1.5 },
  sneeuw: { hak: 420, tik: 0.15, tikHz: 1400, bonk: 0.6, na: 0.05, korrel: 0.7 },
  zand: { hak: 900, tik: 0.25, tikHz: 1800, bonk: 0.45, na: 0.04, korrel: 0.5 },
};

/** Eén voetstap: de hak raakt de vloer, even later de bal van de voet. */
export function voetstap(rate: number, ondergrond: Ondergrond, zaad: number): Golf {
  const { hak, tik, tikHz, bonk, na, korrel = 0 } = LOOPKLANK[ondergrond];
  const toeval = maakToeval(zaad * 31 + hak);
  const ruis = witteRuis(toeval);
  const [kleurHak, kleurTik] = [band(hak * (0.9 + toeval() * 0.2), rate, 1.1), band(tikHz, rate, 1.3)];
  const tweede = 0.055 + toeval() * 0.02;
  // Losse steentjes, sprieten of zand die onder je zool verschuiven.
  const korrels = Array.from({ length: korrel ? 14 : 0 }, () => [toeval() * 0.15, 0.3 + toeval() * 0.7] as const);
  const schuur = band(tikHz * 0.9, rate, 0.8);
  return opPiek(maakGolf(0.26, rate, (t) => {
    const u = t - tweede;
    const hakdeel = kleurHak(ruis()) * Math.exp(-t / na) * 2.2;
    const teen = u > 0 ? kleurTik(ruis()) * Math.exp(-u / (na * 0.8)) * tik : 0;
    const plof = sinus(105 - 90 * t, t) * Math.exp(-t / 0.028) * bonk * 0.55;
    const galm = ondergrond === 'metaal' ? sinus(412, t) * Math.exp(-t / 0.05) * 0.09 : 0;
    const los = korrels.reduce((som, [begin, hard]) => som + (t < begin ? 0 : Math.exp(-(t - begin) / 0.012) * hard), 0);
    const knars = korrel ? schuur(ruis()) * los * korrel : 0;
    return (hakdeel + teen + plof + galm + knars) * zacht(0, 0.0025, t);
  }), rate, 0.5);
}

/** Wieltjes van een koffer op de vloer. De tegelnaden komen er los bij, want die volgen de afstand. */
export function rolkoffer(rate: number): Golf {
  const ruis = witteRuis(maakToeval(88));
  const [laag, midden] = [band(240, rate, 0.8), band(950, rate, 0.9)];
  return opSterkte(maakLus(maakGolf(4.2, rate, (t) =>
    (laag(ruis()) * 1.3 + midden(ruis()) * 0.5) * (0.75 + 0.25 * sinus(11, t))), rate, 0.2), 0.1);
}

/** Twee wieltjes vlak na elkaar over een tegelnaad. */
export function koffertik(rate: number): Golf {
  const ruis = witteRuis(maakToeval(89));
  const [hoog, bak] = [band(1500, rate, 1.6), band(330, rate, 2)];
  const slag = (u: number) => (u < 0 ? 0 : Math.exp(-u / 0.009) * zacht(0, 0.0015, u));
  return opPiek(maakGolf(0.12, rate, (t) => {
    const samen = slag(t) + slag(t - 0.028) * 0.7;
    return hoog(ruis()) * samen + bak(ruis()) * samen * 1.2;
  }), rate, 0.5);
}

/** Iemand gaat zitten: kleren, een plof en hout dat even kraakt. */
export function bank(rate: number, zaad = 0): Golf {
  const ruis = witteRuis(maakToeval(90 + zaad * 17));
  const [stof, plof, hout] = [band(1400, rate, 0.7), band(140, rate, 1.2), band(610, rate, 14)];
  return opPiek(maakGolf(0.9, rate, (t) => {
    const [u, k] = [t - 0.25, t - 0.42];
    const kraak = k > 0 ? hout(ruis()) * Math.exp(-k / 0.12) * (0.5 + 0.5 * sinus(31 - 14 * k, k)) * 2 : 0;
    return stof(ruis()) * zacht(0, 0.2, t) * zacht(0.4, 0.25, t) * 0.35 + (u > 0 ? plof(ruis()) * Math.exp(-u / 0.05) * 2.2 : 0) + kraak;
  }), rate, 0.4);
}

/** Schrik als je tegen iemand botst: 0 is "oef", 1 is "hé". Even hoog als `babbel`, zodat het dezelfde persoon blijft. */
export function schrik(rate: number, soort: number): Golf {
  const [oef, duur] = [soort === 0, soort === 0 ? 0.26 : 0.22];
  const [f1, f2] = oef ? [470, 860] : [560, 1850];
  const [een, twee, dof] = [band(f1, rate, 3), band(f2, rate, 4), laagdoor(2800, rate)];
  const [ruis, lucht] = [witteRuis(maakToeval(330 + soort)), band(2300, rate, 0.8)];
  let fase = 0;
  return opPiek(maakGolf(duur, rate, (t) => {
    const deel = t / duur;
    fase = (fase + (220 * (oef ? 1.15 - 0.4 * deel : 0.98 + 0.3 * deel)) / rate) % 1;
    const keel = (1 - 2 * fase) * 0.8;
    const stem = dof(een(keel) + twee(keel) * 0.7 + keel * 0.12) * zacht(0, 0.015, t) * zacht(oef ? 0.17 : duur, 0.08, t);
    // "Oef" eindigt op lucht, "hé" begint ermee.
    const adem = lucht(ruis()) * (oef ? zacht(0.1, 0.06, t) * zacht(duur, 0.08, t) * 0.35 : Math.exp(-t / 0.025) * 0.4);
    return stem + adem;
  }), rate, 0.5);
}

/** Zachte lettergreep voor een spreekwolkje. Klinkt vriendelijk, zegt niets. */
export function babbel(rate: number, klinker: number): Golf {
  const [f1, f2] = KLINKERS[klinker % KLINKERS.length]!;
  const [een, twee, dof] = [band(f1, rate, 3), band(f2, rate, 4), laagdoor(2400, rate)];
  const HZ = 220;
  let fase = 0;
  return opPiek(maakGolf(0.13, rate, (t) => {
    fase += (HZ * (1 + 0.12 * Math.sin((Math.PI * t) / 0.13))) / rate;
    const bron = Math.sin(2 * Math.PI * fase) + 0.45 * Math.sin(4 * Math.PI * fase) + 0.3 * Math.sin(6 * Math.PI * fase)
      + 0.2 * Math.sin(8 * Math.PI * fase);
    return dof(een(bron) + twee(bron) * 0.7 + bron * 0.2) * zacht(0, 0.02, t) * zacht(0.13, 0.05, t);
  }), rate, 0.4);
}
