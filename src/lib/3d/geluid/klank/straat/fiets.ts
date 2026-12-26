import { band, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, type Golf } from '../dsp';
import { rond, slag } from '../winkel';

/** Trappen: een ketting die over de tandjes loopt, banden op de weg en per slag een zachte duw. */
export function trappen(rate: number): Golf {
  const toeval = maakToeval(601);
  const [wit, roze] = [witteRuis(toeval), rozeRuis(toeval)];
  const [tand, weg] = [band(1900, rate, 2), band(520, rate, 0.7)];
  return opSterkte(maakLus(maakGolf(3.4, rate, (t) => {
    // Twee duwen per omwenteling, want je hebt twee benen.
    const duw = 0.65 + 0.35 * sinus(7 / 3, t);
    return tand(wit()) * Math.exp(-((t * 30) % 1) * 5) * 0.5 * duw + weg(roze()) * (0.8 + 0.3 * duw);
  }), rate, 0.4), 0.06);
}

/** Remmen: rubber dat over de velg schuurt, met een zacht piepje erin. */
export function remmen(rate: number): Golf {
  const wit = witteRuis(maakToeval(602));
  const [schuur, piep] = [band(1250, rate, 0.9), band(1640, rate, 45)];
  return opSterkte(maakLus(maakGolf(2.8, rate, (t) => {
    const ruis = wit();
    return schuur(ruis) * (0.8 + 0.2 * sinus(9, t)) + piep(ruis) * (1.3 + 0.7 * sinus(1.25, t));
  }), rate, 0.4), 0.06);
}

/** Ringslot: de beugel ratelt rond en klikt vast. */
export function fietsslot(rate: number, zaad: number): Golf {
  const toeval = maakToeval(610 + zaad);
  const ruis = witteRuis(toeval);
  const [ratel, klik] = [band(2600 * rond(toeval), rate, 2), band(1300 * rond(toeval), rate, 2.5)];
  const eind = 0.34 * rond(toeval, 0.15);
  return opPiek(maakGolf(0.62, rate, (t) => {
    const wit = ruis();
    const tikt = t < eind ? Math.exp(-((t * 42) % 1) * 6) * zacht(0, 0.05, t) * 0.5 : 0;
    return ratel(wit) * tikt + klik(wit) * slag(t - eind, 0.018) * 2.4 + sinus(1870, t) * slag(t - eind, 0.06) * 0.25;
  }), rate, 0.4);
}

/** Standaard: een veer zingt en de metalen poot slaat tegen zijn aanslag. */
export function standaard(rate: number, zaad: number): Golf {
  const toeval = maakToeval(620 + zaad);
  const ruis = witteRuis(toeval);
  const [poot, dof] = [band(820 * rond(toeval, 0.15), rate, 3), laagdoor(300, rate)];
  const [veer, eind] = [640 * rond(toeval), 0.13 * rond(toeval, 0.2)];
  return opPiek(maakGolf(0.55, rate, (t) => {
    const [wit, u] = [ruis(), t - eind];
    return sinus(veer * (1 + 0.04 * sinus(28, t)), t) * zacht(0, 0.02, t) * Math.exp(-t / 0.09) * 0.2
      + poot(wit) * slag(u, 0.03) * 2.2 + dof(wit) * slag(u, 0.04) * 1.5 + (u > 0 ? sinus(1420, u) * slag(u, 0.1) * 0.22 : 0);
  }), rate, 0.4);
}
