import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';
import { rond, slag } from './winkel';

/** Kleine geluiden op een station die je pas mist als ze er niet zijn. */

/** Stationsklok: elke seconde een droge tik, heen net anders dan terug. */
export function kloktik(rate: number): Golf {
  const [ruis, tik, kast] = [witteRuis(maakToeval(900)), band(2100, rate, 3), band(520, rate, 4)];
  return opPiek(maakGolf(2, rate, (t) => {
    const [heen, terug, wit] = [slag(t - 0.05, 0.01), slag(t - 1.05, 0.01) * 0.75, ruis()];
    return tik(wit) * (heen + terug) + kast(wit) * (slag(t - 0.05, 0.03) + slag(t - 1.05, 0.025)) * 1.4;
  }), rate, 0.4);
}

/** Een omroepluidspreker die aan staat zonder dat er iemand praat. */
export function omroepzoem(rate: number): Golf {
  const [ruis, sis] = [witteRuis(maakToeval(901)), band(3000, rate, 0.6)];
  return opSterkte(maakLus(maakGolf(3.25, rate, (t) =>
    sinus(100, t) * 0.3 + sinus(200, t, 1) * 0.22 + sinus(300, t, 2) * 0.12 + sis(ruis()) * 0.12), rate, 0.25), 0.05);
}

/** Lift die iets laat horen dat op een stem lijkt: een zachte "aa-oo", zonder woord. */
export function liftstem(rate: number): Golf {
  const [aa, oo, hoog] = [band(760, rate, 4), band(450, rate, 4), band(1150, rate, 5)];
  let fase = 0;
  return opPiek(maakGolf(0.85, rate, (t) => {
    const over = zacht(0.32, 0.46, t);
    fase = (fase + (262 - 42 * over) / rate) % 1;
    const bron = 1 - 2 * fase;
    return (aa(bron) * (1 - over) + oo(bron) * (0.3 + over) + hoog(bron) * 0.4) * zacht(0, 0.06, t) * zacht(0.85, 0.55, t);
  }), rate, 0.32);
}

/** Kaartautomaat: de printer ratelt, dan valt het kaartje in het bakje. */
export function kaartautomaat(rate: number, zaad: number): Golf {
  const toeval = maakToeval(910 + zaad);
  const [ruis, kop, bak] = [witteRuis(toeval), band(1700 * rond(toeval), rate, 1.6), band(420, rate, 1.5)];
  const [regels, val] = [21 * rond(toeval), 1.25 * rond(toeval, 0.08)];
  return opPiek(maakGolf(1.7, rate, (t) => {
    const wit = ruis();
    const print = kop(wit) * (0.35 + 0.65 * Math.max(0, sinus(regels, t))) * zacht(0, 0.05, t) * zacht(1, 0.93, t);
    return print + kop(wit) * slag(t - val, 0.02) + bak(wit) * (slag(t - val, 0.03) + slag(t - val - 0.09, 0.02) * 0.5) * 2.4;
  }), rate, 0.36);
}

/** Drankautomaat: de motor draait, het blikje valt en rolt tegen het luik. */
export function blikval(rate: number, zaad: number): Golf {
  const toeval = maakToeval(920 + zaad);
  const [ruis, plof] = [witteRuis(toeval), band(190, rate, 1.2)];
  const [blik, rol] = [band(1350 * rond(toeval), rate, 9), band(600, rate, 1)];
  const [val, tik] = [0.8 * rond(toeval, 0.1), 1.25 * rond(toeval, 0.06)];
  return opPiek(maakGolf(1.7, rate, (t) => {
    const wit = ruis();
    const motor = (sinus(120, t) + 0.5 * sinus(240, t)) * zacht(0, 0.05, t) * zacht(0.7, 0.6, t) * 0.14;
    const klap = plof(wit) * (slag(t - val, 0.05) * 3 + slag(t - tik, 0.04))
      + blik(wit) * (slag(t - val, 0.08) * 2.4 + slag(t - tik, 0.05));
    return motor + klap + rol(wit) * zacht(val, val + 0.1, t) * zacht(tik, tik - 0.05, t) * 0.35;
  }), rate, 0.44);
}

/** Lucht die een trein voor zich uit door de tunnel duwt. */
export function tunnelwind(rate: number): Golf {
  const [roze, laag, fluit] = [rozeRuis(maakToeval(930)), laagdoor(330, rate), band(610, rate, 5)];
  return opSterkte(zonderGedreun(maakLus(maakGolf(6.6, rate, (t) => {
    const lucht = roze();
    return laag(lucht) * (1 + 0.2 * sinus(0.5, t)) + fluit(lucht) * (0.5 + 0.3 * sinus(1 / 3, t, 1));
  }), rate, 0.6), rate), 0.11);
}

/** Twee treinstellen worden gekoppeld: een zware klap, de haak en lucht. */
export function koppelen(rate: number, zaad: number): Golf {
  const toeval = maakToeval(940 + zaad);
  const [ruis, dreun, staal] = [witteRuis(toeval), band(120, rate, 1), band(880 * rond(toeval), rate, 12)];
  const [klik, lucht] = [band(1900, rate, 2), hoogdoor(2200, rate)];
  const haak = 0.32 * rond(toeval, 0.2);
  return opPiek(maakGolf(2, rate, (t) => {
    const wit = ruis();
    return dreun(wit) * slag(t, 0.11) * 4 + staal(wit) * slag(t, 0.22) * 2.4 + klik(wit) * slag(t - haak, 0.02) * 1.5
      + lucht(wit) * zacht(0.7, 0.75, t) * Math.exp(-Math.max(0, t - 0.75) / 0.25) * 0.4;
  }), rate, 0.5);
}
