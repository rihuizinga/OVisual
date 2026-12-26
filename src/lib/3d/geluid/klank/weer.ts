import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';

/** Wind met vlagen; de vlagen passen precies in de lus. */
export function wind(rate: number): Golf {
  const SEC = 13;
  const roze = rozeRuis(maakToeval(61));
  const [laag, midden] = [laagdoor(260, rate), band(480, rate, 1.1)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(SEC, rate, (t) => {
    const vlaag = 0.55 + 0.25 * sinus(2 / 12, t) + 0.2 * sinus(5 / 12, t, 1.3);
    const ruis = roze();
    return laag(ruis) * (0.5 + vlaag) + midden(ruis) * vlaag ** 2 * 0.9;
  }), rate, 1), rate), 0.1);
}

/** Het gelijkmatige ruisen van regen verderop. */
export function regenruis(rate: number): Golf {
  const roze = rozeRuis(maakToeval(71));
  const [onder, boven] = [hoogdoor(500, rate), laagdoor(5200, rate, 0.5)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(6, rate, () => boven(onder(roze()))), rate, 0.6), rate), 0.09);
}

/** Losse druppels op de kap en de grond dichtbij. */
export function druppels(rate: number): Golf {
  const toeval = maakToeval(72);
  const golf = maakGolf(6, rate, () => 0);
  for (let d = 0; d < 330; d++) {
    const begin = Math.floor(toeval() * (golf.length - rate * 0.06));
    const [hz, sterkte, uit] = [900 + toeval() ** 2 * 3000, toeval() ** 3, 0.003 + toeval() * 0.006];
    for (let i = 0; i < rate * 0.05; i++) {
      const t = i / rate;
      golf[begin + i]! += sinus(hz * (1 + t * 4), t) * Math.exp(-t / uit) * zacht(0, 0.001, t) * sterkte;
    }
  }
  return opSterkte(maakLus(golf, rate, 0.3), 0.05);
}

interface Fluit {
  sec: number;
  hz: (t: number) => number;
  sterkte: (t: number) => number;
}

/** Vier verzonnen vogeltjes; geen opnames en geen echte soorten. */
const FLUITEN: Fluit[] = [
  { sec: 0.62, hz: (t) => 2900 + 500 * sinus(9, t), sterkte: (t) => Math.max(0, sinus(9, t)) },
  { sec: 0.75, hz: (t) => 2500 - 900 * ((t * 4) % 1), sterkte: (t) => Math.sin(Math.PI * ((t * 4) % 1)) },
  { sec: 0.5, hz: (t) => (t < 0.22 ? 3300 : 2600), sterkte: (t) => (t < 0.22 ? zacht(0.22, 0.15, t) : zacht(0.22, 0.27, t)) },
  { sec: 0.9, hz: (t) => 2100 + 350 * t + 130 * sinus(24, t), sterkte: (t) => 0.7 + 0.3 * sinus(24, t) },
];
export const AANTAL_FLUITEN = FLUITEN.length;

export function vogel(rate: number, soort: number): Golf {
  const { sec, hz, sterkte } = FLUITEN[soort % FLUITEN.length]!;
  let fase = 0;
  return opPiek(maakGolf(sec, rate, (t) => {
    fase += hz(t) / rate;
    return Math.sin(2 * Math.PI * fase) * sterkte(t) * zacht(0, 0.03, t) * zacht(sec, sec - 0.08, t);
  }), rate, 0.3);
}

/** Onweer. Dichtbij hoor je eerst een krakende klap, ver weg alleen het rollen. */
export function donder(rate: number, zaad: number, ver: boolean): Golf {
  const toeval = maakToeval((ver ? 960 : 950) + zaad);
  const [roze, wit] = [rozeRuis(toeval), witteRuis(toeval)];
  const [rol, midden] = [laagdoor(ver ? 170 : 260, rate), band(420, rate, 0.8)];
  const [kraak, zonderDiep] = [band(1900, rate, 0.6), hoogdoor(45, rate)];
  const golven = Array.from({ length: 6 }, (_, i) => [i * 0.55 + toeval() * 0.5, 0.4 + toeval() * 0.6] as const);
  const SEC = 5;
  return opPiek(maakGolf(SEC, rate, (t) => {
    const rollen = golven.reduce((som, [begin, hard]) =>
      som + zacht(begin, begin + 0.12, t) * Math.exp(-Math.max(0, t - begin) / 0.6) * hard, 0);
    const ruis = zonderDiep(roze());
    const klap = ver ? 0 : kraak(wit()) * (Math.exp(-t / 0.09) + 0.5 * Math.exp(-Math.abs(t - 0.22) / 0.05)) * 1.6;
    return (rol(ruis) * 2 + midden(ruis) * (ver ? 0.12 : 0.5)) * rollen * zacht(SEC, SEC - 1.5, t) + klap;
  }), rate, ver ? 0.42 : 0.6);
}

/** Hagel: harde korrels die op kappen en tegels stuiteren. */
export function hagel(rate: number): Golf {
  const toeval = maakToeval(970);
  const golf = maakGolf(5, rate, () => 0);
  for (let d = 0; d < 700; d++) {
    const begin = Math.floor(toeval() * (golf.length - rate * 0.14));
    const [hz, hard, stuit] = [2200 + toeval() * 3600, 0.2 + toeval() ** 2, 0.04 + toeval() * 0.05];
    for (const [na, deel] of [[0, 1], [stuit, 0.35]] as const) {
      for (let i = 0; i < rate * 0.02; i++) {
        const t = i / rate;
        golf[begin + Math.floor(na * rate) + i]! += sinus(hz, t) * Math.exp(-t / 0.003) * zacht(0, 0.0006, t) * hard * deel;
      }
    }
  }
  return opSterkte(maakLus(golf, rate, 0.3), 0.07);
}

const slagVan = (u: number, uit: number) => (u < 0 ? 0 : Math.exp(-u / uit) * zacht(0, 0.002, u));

/** Vuurpijl: fluitend omhoog, een doffe knal en dan knetteren. */
export function vuurpijl(rate: number, zaad: number): Golf {
  const toeval = maakToeval(980 + zaad);
  const [ruis, knal, plof] = [witteRuis(toeval), band(700, rate, 0.5), laagdoor(200, rate)];
  const op = 0.7 + toeval() * 0.4;
  const knetter = Array.from({ length: 40 }, () => [0.25 + toeval() ** 1.4 * 1.3, 0.2 + toeval() * 0.8] as const);
  const spat = maakGolf(op + 2, rate, () => 0);
  for (const [na, hard] of zaad % 2 ? knetter : []) spat[Math.floor((op + na) * rate)] = hard;
  const kleur = hoogdoor(1800, rate);
  let [fase, nu] = [0, 0];
  return opPiek(maakGolf(op + 2, rate, (t, i) => {
    const [u, wit] = [t - op, ruis()];
    fase += (1300 + 1500 * (t / op)) / rate;
    const fluit = Math.sin(2 * Math.PI * fase) * zacht(0, 0.15, t) * zacht(op, op - 0.15, t) * 0.12;
    nu = nu * Math.exp(-1 / (0.004 * rate)) + spat[i]!;
    return fluit + knal(wit) * slagVan(u, 0.09) * 1.6 + plof(wit) * slagVan(u, 0.3) * 4 + kleur(wit) * nu * 0.35;
  }), rate, 0.5);
}

/** De maandelijkse test van het luchtalarm: een aanhoudende, licht zwevende toon. Zelf berekend, niet opgenomen. */
export function luchtalarm(rate: number): Golf {
  const [galm, hoorn] = [rozeRuis(maakToeval(990)), band(900, rate, 0.7)];
  return opSterkte(maakLus(maakGolf(4.3, rate, (t) => {
    const toon = [1, 2, 3, 4].reduce((som, n) => som + (sinus(410 * n, t) + sinus(413 * n, t, n)) / n ** 1.3, 0);
    return (hoorn(toon) + toon * 0.3) * (0.9 + 0.1 * sinus(0.5, t)) + galm() * 0.05;
  }), rate, 0.3), 0.12);
}
