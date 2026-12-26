import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from '../dsp';
import { rond, slag } from '../winkel';

/** Eend: een paar kwaken, elke volgende iets zachter en lager. */
export function kwaak(rate: number, zaad: number): Golf {
  const toeval = maakToeval(700 + zaad);
  const ruis = witteRuis(toeval);
  const [aantal, lengte, toon] = [2 + Math.floor(toeval() * 4), 0.17 * rond(toeval, 0.2), 215 * rond(toeval, 0.15)];
  const [snavel, neus] = [band(1150 * rond(toeval), rate, 2), band(2300, rate, 2.5)];
  const ritme = lengte * 1.55;
  let fase = 0;
  return opPiek(maakGolf(aantal * ritme + 0.05, rate, (t) => {
    const nr = Math.floor(t / ritme);
    const u = (t - nr * ritme) / lengte;
    if (nr >= aantal || u > 1) return 0;
    fase = (fase + (toon * (1.12 - 0.3 * u) * (1 - nr * 0.03)) / rate) % 1;
    const riet = (fase < 0.3 ? 1 : -0.43) + ruis() * 0.25;
    return (snavel(riet) + neus(riet) * 0.6) * zacht(0, 0.1, u) * zacht(1, 0.55, u) * (1 - nr * 0.13);
  }), rate, 0.34);
}

/** Een eend landt op het water: spetters en een paar belletjes. */
export function plons(rate: number, zaad: number): Golf {
  const toeval = maakToeval(710 + zaad);
  const ruis = witteRuis(toeval);
  const [plof, spat] = [band(420 * rond(toeval, 0.15), rate, 0.9), hoogdoor(1600, rate)];
  const bellen = Array.from({ length: 6 }, () => ({ begin: 0.1 + toeval() * 0.6, hz: 380 + toeval() * 600, uit: 0.02 + toeval() * 0.04 }));
  return opPiek(maakGolf(1.1, rate, (t) => {
    const wit = ruis();
    return plof(wit) * slag(t, 0.12) * 1.8 + spat(wit) * zacht(0, 0.05, t) * Math.exp(-t / 0.16) * 0.5
      + bellen.reduce((som, { begin, hz, uit }) => {
        const u = t - begin;
        return u < 0 ? som : som + sinus(hz * (1 + 4 * u), u) * slag(u, uit) * 0.35;
      }, 0);
  }), rate, 0.36);
}

/** Druppels die ergens op vallen: hol en laag op een dak, kort en spetterend op straat. */
function vallend(rate: number, zaad: number, { hz, breed, uit, aantal }: Record<'hz' | 'breed' | 'uit' | 'aantal', number>): Golf {
  const toeval = maakToeval(zaad);
  const golf = maakGolf(6.5, rate, () => 0);
  const ruis = witteRuis(toeval);
  for (let d = 0; d < aantal; d++) {
    const begin = Math.floor(toeval() * (golf.length - rate * 0.1));
    const [toon, sterkte, na] = [hz * (1 + (toeval() - 0.5) * breed), 0.15 + toeval() ** 3, uit * (0.6 + toeval() * 0.8)];
    for (let i = 0; i < na * 6 * rate; i++) {
      const t = i / rate;
      golf[begin + i]! += (sinus(toon, t) * 0.6 + ruis() * 0.35) * slag(t, na) * sterkte;
    }
  }
  return golf;
}

/** Regen op het dak boven je: veel doffe tikken door elkaar. */
export function dakregen(rate: number): Golf {
  const golf = vallend(rate, 720, { hz: 430, breed: 0.9, uit: 0.008, aantal: 900 });
  const dof = laagdoor(1500, rate);
  return opSterkte(zonderGedreun(maakLus(golf.map((x) => dof(x)), rate, 0.5), rate), 0.07);
}

/** Regen op straat: spetters op steen, en water dat in een put loopt. */
export function straatregen(rate: number): Golf {
  const golf = vallend(rate, 721, { hz: 2100, breed: 1.1, uit: 0.004, aantal: 700 });
  const ruis = witteRuis(maakToeval(722));
  const [put, borrel] = [band(620, rate, 1.4), band(1150, rate, 3)];
  return opSterkte(maakLus(golf.map((x, i) => {
    const [t, wit] = [i / rate, ruis()];
    return x + put(wit) * 0.09 * (0.7 + 0.3 * sinus(5, t)) + borrel(wit) * 0.08 * Math.max(0, sinus(3.5, t) * sinus(1.5, t, 1));
  }), rate, 0.5), 0.06);
}
