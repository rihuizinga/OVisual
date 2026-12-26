import {
  band, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';
import { rond, slag } from './winkel';

/** De stad in de verte: verkeer dat samensmelt, zonder dat je één auto herkent. */
export function stadsruis(rate: number): Golf {
  const roze = rozeRuis(maakToeval(501));
  const [laag, midden] = [band(170, rate, 0.6), band(620, rate, 0.6)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(12, rate, (t) => {
    const golf = 0.75 + 0.15 * sinus(1 / 5.5, t) + 0.1 * sinus(1 / 3.7, t, 2);
    const ruis = roze();
    return (laag(ruis) * 1.2 + midden(ruis) * 0.5) * golf;
  }), rate, 1), rate), 0.09);
}

/** Eén bronzen klok. De bijtonen zijn die van een kerkklok: ook een kleine terts, dat maakt hem weemoedig. */
export function bronsklok(rate: number): Golf {
  const HZ = 220;
  const tonen = [
    [0.5, 0.35, 2.6], [1, 0.9, 1.5], [1.19, 0.5, 1.2], [1.5, 0.3, 0.9],
    [2, 0.75, 0.8], [2.67, 0.3, 0.4], [4.1, 0.2, 0.2],
  ] as const;
  return opPiek(maakGolf(4.5, rate, (t) => tonen.reduce((som, [keer, hard, uit]) =>
    som + (sinus(HZ * keer, t) + 0.35 * sinus(HZ * keer * 1.003, t)) * hard * Math.exp(-t / uit), 0)
    * zacht(0, 0.004, t) * zacht(4.5, 3.6, t)), rate, 0.45);
}

/** Klein klokje van een carillon. */
export function carillonklok(rate: number): Golf {
  const HZ = 880;
  return opPiek(maakGolf(1.8, rate, (t) => (sinus(HZ, t) * Math.exp(-t / 0.7) + 0.4 * sinus(HZ * 1.19, t) * Math.exp(-t / 0.4)
    + 0.5 * sinus(HZ * 2, t) * Math.exp(-t / 0.3) + 0.25 * sinus(HZ * 3.01, t) * Math.exp(-t / 0.12))
    * zacht(0, 0.003, t) * zacht(1.8, 1.4, t)), rate, 0.4);
}

/** Water dat tegen de kade klotst. */
export function gracht(rate: number): Golf {
  const toeval = maakToeval(503);
  const golf = maakGolf(8, rate, () => 0);
  const ruis = witteRuis(toeval);
  const [dof, kabbel] = [laagdoor(500, rate), band(900, rate, 0.8)];
  for (let i = 0; i < golf.length; i++) {
    const t = i / rate;
    const wit = ruis();
    golf[i] = dof(wit) * 0.2 * (1 + 0.5 * sinus(0.5, t)) + kabbel(wit) * 0.12 * Math.max(0, sinus(0.75, t) * sinus(0.31, t, 1)) ** 2;
  }
  for (let b = 0; b < 70; b++) {
    const [begin, hz, uit] = [Math.floor(toeval() * (golf.length - rate * 0.2)), 320 + toeval() * 700, 0.02 + toeval() * 0.03];
    const hard = 0.05 + toeval() ** 2 * 0.2;
    for (let i = 0; i < rate * 0.15; i++) {
      const t = i / rate;
      golf[begin + i]! += sinus(hz * (1 + t * 5), t) * slag(t, uit) * hard;
    }
  }
  return opSterkte(zonderGedreun(maakLus(golf, rate, 0.5), rate), 0.07);
}

/** Oud bootje: een trage motor met een holle uitlaat. */
export function bootmotor(rate: number): Golf {
  const wit = witteRuis(maakToeval(504));
  const [pof, water] = [band(190, rate, 1.6), band(800, rate, 0.7)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(4, rate, (t) => {
    const fase = (t * 7.5) % 1;
    const ruis = wit();
    return pof(ruis) * Math.exp(-fase * 6) * 2.6 + sinus(150, t) * Math.exp(-fase * 7) * 0.4 + water(ruis) * 0.07;
  }), rate, 0.4), rate), 0.1);
}

/** Meeuw: een paar lange, klagende uithalen. */
export function meeuw(rate: number, zaad: number): Golf {
  const toeval = maakToeval(510 + zaad);
  const ruis = witteRuis(toeval);
  const [aantal, lengte, toon] = [2 + Math.floor(toeval() * 3), 0.3 * rond(toeval, 0.25), 1150 * rond(toeval, 0.15)];
  const [keel, schor] = [band(1900, rate, 1.2), band(2500, rate, 1)];
  let fase = 0;
  return opPiek(maakGolf(aantal * lengte * 1.25 + 0.1, rate, (t) => {
    const nr = Math.floor(t / (lengte * 1.25));
    const u = (t - nr * lengte * 1.25) / lengte;
    if (nr >= aantal || u > 1) return 0;
    fase += (toon * (1 - nr * 0.04) * (0.8 + 0.45 * zacht(0, 0.25, u) - 0.35 * zacht(0.4, 1, u))) / rate;
    const zaag = Math.sin(2 * Math.PI * fase) + 0.6 * Math.sin(4 * Math.PI * fase) + 0.4 * Math.sin(6 * Math.PI * fase);
    return (keel(zaag) + zaag * 0.2 + schor(ruis()) * 0.25) * zacht(0, 0.12, u) * zacht(1, 0.6, u);
  }), rate, 0.33);
}

/** Kauw: kort en hees, zoals rond een oude toren. */
export function kauw(rate: number, zaad: number): Golf {
  const toeval = maakToeval(520 + zaad);
  const ruis = witteRuis(toeval);
  const [aantal, toon] = [1 + Math.floor(toeval() * 3), 920 * rond(toeval, 0.12)];
  const keel = band(1700 * rond(toeval), rate, 1.5);
  let fase = 0;
  return opPiek(maakGolf(aantal * 0.27 + 0.05, rate, (t) => {
    const u = (t % 0.27) / 0.16;
    if (u > 1 || t > aantal * 0.27) return 0;
    fase += (toon * (1.25 - 0.45 * u)) / rate;
    const zaag = Math.sin(2 * Math.PI * fase) + 0.7 * Math.sin(4 * Math.PI * fase) + 0.5 * Math.sin(6 * Math.PI * fase);
    return (keel(zaag) + keel(ruis()) * 0.6 + zaag * 0.12) * zacht(0, 0.1, u) * zacht(1, 0.5, u);
  }), rate, 0.33);
}

/** Bladeren in de wind. */
export function bladeren(rate: number): Golf {
  const wit = witteRuis(maakToeval(505));
  const [blad, tak] = [band(2700, rate, 0.7), band(900, rate, 0.7)];
  const glad = laagdoor(5500, rate);
  return opSterkte(maakLus(maakGolf(9, rate, (t) => {
    const vlaag = 0.5 + 0.3 * sinus(2 / 8, t) + 0.2 * sinus(5 / 8, t, 1);
    const ruis = wit();
    return glad(blad(ruis) * vlaag + tak(ruis) * vlaag ** 2 * 0.4);
  }), rate, 1), 0.06);
}

/** Bouwplaats: hameren, een boor of een plank die valt. */
export function bouw(rate: number, zaad: number): Golf {
  const toeval = maakToeval(530 + zaad);
  const ruis = witteRuis(toeval);
  const [hout, staal, boor] = [band(480 * rond(toeval, 0.2), rate, 2.5), band(1700 * rond(toeval, 0.2), rate, 5), band(1000, rate, 1.2)];
  const boort = zaad % 3 === 1;
  const slagen = Array.from({ length: zaad % 3 === 2 ? 2 : 5 }, (_, nr) => nr * 0.42 * rond(toeval, 0.08));
  return opPiek(maakGolf(2.4, rate, (t) => {
    const wit = ruis();
    if (boort) return (boor(wit) * (0.6 + 0.4 * sinus(38, t)) + sinus(330, t) * 0.12) * zacht(0, 0.2, t) * zacht(2.3, 2, t);
    return slagen.reduce((som, begin) => som + slag(t - begin, 0.05), 0) * (hout(wit) * 1.6 + staal(wit) * 0.9);
  }), rate, 0.42);
}
