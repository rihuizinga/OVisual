import { band, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf } from '../dsp';
import { koffiemolen, rond, slag, stoom } from '../winkel';

/** Flesje of blikje uit het schap: het tikt tegen de rest en de plank. */
export function flesje(rate: number, zaad: number): Golf {
  const toeval = maakToeval(770 + zaad);
  const ruis = witteRuis(toeval);
  const [plank, hz] = [band(480 * rond(toeval, 0.15), rate, 2), 1650 * rond(toeval, 0.25)];
  const tweede = 0.12 * rond(toeval, 0.4);
  return opPiek(maakGolf(0.5, rate, (t) => {
    const glas = (u: number) => (u < 0 ? 0 : (sinus(hz, u) + 0.4 * sinus(hz * 2.6, u) * Math.exp(-u / 0.015)) * slag(u, 0.05));
    return glas(t - 0.01) * 0.6 + glas(t - tweede) * 0.35 + plank(ruis()) * (slag(t, 0.015) + slag(t - tweede, 0.012) * 0.7) * 1.6;
  }), rate, 0.33);
}

/** Winkelmandje: het hengsel klapt om en plastic schuift langs plastic. */
export function mandje(rate: number, zaad: number): Golf {
  const toeval = maakToeval(780 + zaad);
  const ruis = witteRuis(toeval);
  const [schuif, tik] = [band(1500 * rond(toeval), rate, 0.9), band(760 * rond(toeval), rate, 2.5)];
  const klap = 0.38 * rond(toeval, 0.15);
  return opPiek(maakGolf(0.75, rate, (t) => {
    const wit = ruis();
    return schuif(wit) * zacht(0, 0.08, t) * zacht(0.32, 0.2, t) * 0.45
      + tik(wit) * (slag(t - klap, 0.02) + 0.6 * slag(t - klap - 0.07, 0.016)) * 2.2;
  }), rate, 0.34);
}

/** Vier toetsen op het pinapparaat, voor iedereen gelijk: er valt geen code uit te horen. */
export function pinnen(rate: number): Golf {
  return opPiek(maakGolf(1.25, rate, (t) => {
    const u = t % 0.3;
    return t > 1.2 ? 0 : (sinus(1396.91, u) + 0.2 * sinus(2793.8, u)) * zacht(0, 0.004, u) * zacht(0.07, 0.045, u);
  }), rate, 0.28);
}

/** Achter de koffiebar: om en om malen en melk opstomen. */
export const barista = (rate: number, zaad: number) => (zaad % 2 === 0 ? koffiemolen : stoom)(rate, 40 + zaad);
