import { band, laagdoor, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf } from './dsp';
import { rond, slag } from './winkel';

/** Wat mensen bij zich hebben: chips, een rits, een krant, een paraplu en een instrument. */
interface Geritsel {
  zaad: number;
  sec: number;
  aantal: number;
  hz: number;
  /** Zo lang klinkt één korrel na, in seconden. */
  uit: number;
}

/** Korrelig geritsel; `vorm` zegt hoe hard, van begin (0) tot eind (1). */
function korrels(rate: number, { zaad, sec, aantal, hz, uit }: Geritsel, vorm: (u: number) => number): Golf {
  const toeval = maakToeval(zaad);
  const [ruis, kleur] = [witteRuis(toeval), band(hz * rond(toeval), rate, 1.2)];
  const kracht = maakGolf(sec, rate, () => 0);
  for (let i = 0; i < aantal; i++) kracht[Math.floor(toeval() * (kracht.length - 1))]! += 0.3 + toeval() * 0.7;
  const val = Math.exp(-1 / (uit * rate));
  let nu = 0;
  return opPiek(maakGolf(sec, rate, (t, i) => {
    nu = nu * val + kracht[i]! * vorm(t / sec);
    return kleur(ruis()) * nu;
  }), rate, 0.36);
}

/** Drie happen die steeds zachter kraken. */
export const chips = (rate: number, zaad: number) =>
  korrels(rate, { zaad: 790 + zaad, sec: 1.5, aantal: 150, hz: 3100, uit: 0.004 }, (u) => Math.exp(-((u * 3) % 1) * 3.5) * (1 - u * 0.4));

/** Rits van een jas of tas, steeds sneller. */
export const rits = (rate: number, zaad: number) =>
  korrels(rate, { zaad: 800 + zaad, sec: 0.55, aantal: 90, hz: 3600, uit: 0.003 },
    (u) => zacht(0, 0.1, u) * (0.5 + 0.5 * u) * zacht(1, 0.93, u));

/** Een krant wordt omgeslagen. */
export const krant = (rate: number, zaad: number) =>
  korrels(rate, { zaad: 810 + zaad, sec: 0.95, aantal: 260, hz: 2200, uit: 0.012 },
    (u) => zacht(0, 0.25, u) * zacht(0.7, 0.45, u) + 0.8 * Math.exp(-(((u - 0.8) / 0.06) ** 2)));

/** Paraplu: het knopje klikt, het doek springt open. */
export function paraplu(rate: number, zaad: number): Golf {
  const toeval = maakToeval(820 + zaad);
  const [ruis, klik] = [witteRuis(toeval), band(2600, rate, 2)];
  const [doek, plof] = [band(700 * rond(toeval), rate, 0.7), band(170, rate, 1.2)];
  const open = 0.13 * rond(toeval, 0.2);
  return opPiek(maakGolf(0.6, rate, (t) => {
    const [wit, u] = [ruis(), t - open];
    return klik(wit) * slag(t, 0.006) + doek(wit) * zacht(open * 0.4, open, t) * Math.exp(-Math.max(0, u) / 0.07)
      + plof(wit) * slag(u, 0.05) * 2;
  }), rate, 0.42);
}

/** Zelfbedachte wijsjes: [halve tonen boven de grondtoon, tellen]. */
type Wijs = readonly (readonly [toon: number, tellen: number])[];
const WIJZEN: readonly Wijs[] = [
  [[0, 1], [4, 1], [7, 1], [9, 1], [7, 2], [5, 1], [2, 1], [4, 1], [7, 1], [2, 1], [-1, 1], [0, 3]],
  [[7, 1.5], [5, 0.5], [3, 1], [0, 1], [2, 1.5], [3, 0.5], [5, 2], [8, 1], [7, 1], [3, 1], [2, 1], [0, 3]],
  [[0, 0.5], [2, 0.5], [4, 1], [9, 1], [4, 1], [2, 0.5], [4, 0.5], [5, 1], [11, 1], [5, 1], [7, 1], [4, 1], [0, 3]],
];
const hertz = (grond: number, halve: number) => grond * 2 ** (halve / 12);
const basBij = (halve: number) => (halve > 6 ? 7 : 0);
const lengteVan = (wijs: Wijs, tel: number) => wijs.reduce((som, [, tellen]) => som + tellen * tel, 0);

function speelWijs(wijs: Wijs, tel: number, noot: (halve: number, begin: number, sec: number) => void) {
  let begin = 0;
  for (const [halve, tellen] of wijs) {
    noot(halve, begin, tellen * tel);
    begin += tellen * tel;
  }
}

/** Straatmuzikant met gitaar: getokkelde snaren met een bas eronder. */
export function gitaar(rate: number, zaad: number): Golf {
  const [wijs, tel, toeval] = [WIJZEN[zaad % 3]!, 0.36, maakToeval(830 + zaad)];
  const golf = maakGolf(lengteVan(wijs, tel) + 0.8, rate, () => 0);
  /** Een snaar: een stukje ruis dat rondloopt en steeds doffer wordt. */
  const tokkel = (hz: number, begin: number, hard: number) => {
    const snaar = Array.from({ length: Math.round(rate / hz) }, () => toeval() * 2 - 1);
    const midden = snaar.reduce((som, x) => som + x, 0) / snaar.length;
    const start = Math.floor(begin * rate);
    for (let i = 0; i < rate * 1.3 && start + i < golf.length; i++) {
      const [plek, volgende] = [i % snaar.length, (i + 1) % snaar.length];
      golf[start + i]! += (snaar[plek]! - midden) * hard * zacht(1.3, 0.9, i / rate) * zacht(0, 0.002, i / rate);
      snaar[plek] = midden + (snaar[plek]! + snaar[volgende]! - 2 * midden) * 0.4985;
    }
  };
  speelWijs(wijs, tel, (halve, begin, sec) => {
    tokkel(hertz(293.66, halve), begin, 0.7);
    if (sec >= tel) tokkel(hertz(146.83, basBij(halve)), begin, 0.5);
  });
  const hout = laagdoor(3400, rate);
  return opPiek(golf.map((x) => hout(x)), rate, 0.42);
}

/** Straatmuzikant met accordeon: twee net verschillende rietjes die tegen elkaar zweven. */
export function accordeon(rate: number, zaad: number): Golf {
  const [wijs, tel] = [WIJZEN[(zaad + 1) % 3]!, 0.4];
  const golf = maakGolf(lengteVan(wijs, tel) + 0.2, rate, () => 0);
  const riet = (hz: number, t: number) => [1, 2, 3, 4, 5].reduce((som, n) => som + sinus(hz * n, t) / n ** 1.2, 0);
  speelWijs(wijs, tel, (halve, begin, sec) => {
    const [hz, bas, start] = [hertz(392, halve), hertz(196, basBij(halve)), Math.floor(begin * rate)];
    for (let i = 0; i < sec * rate && start + i < golf.length; i++) {
      const t = i / rate;
      golf[start + i]! += (riet(hz, t) + riet(hz * 1.006, t) + riet(bas, t) * 0.5) * zacht(0, 0.05, t) * zacht(sec, sec - 0.06, t);
    }
  });
  return opPiek(golf, rate, 0.34);
}
