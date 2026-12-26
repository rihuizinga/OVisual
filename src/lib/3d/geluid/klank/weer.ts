import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, zacht, zonderGedreun, type Golf,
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
