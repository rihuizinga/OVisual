import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';
import { rond, slag } from './winkel';

const lus = (sec: number, rate: number, waarde: (t: number) => number, sterkte: number) =>
  opSterkte(zonderGedreun(maakLus(maakGolf(sec, rate, waarde), rate, 0.4), rate), sterkte);

/** Dieselmotor die stationair draait: ontploffinkjes met een ratel erop. */
export function diesel(rate: number): Golf {
  const toeval = maakToeval(401);
  const wit = witteRuis(toeval);
  const [buik, ratel] = [band(150, rate, 1.2), band(1150, rate, 1)];
  return lus(4, rate, (t) => {
    const fase = (t * 34) % 1;
    const plof = Math.exp(-fase * 5) * (0.85 + 0.15 * sinus(4.25, t));
    const ruis = wit();
    return buik(ruis) * plof * 2.4 + ratel(ruis) * plof * 0.5 + sinus(68, t) * 0.12 + sinus(136, t) * 0.1;
  }, 0.1);
}

/** Banden op de weg. */
export function banden(rate: number): Golf {
  const roze = rozeRuis(maakToeval(402));
  const [weg, sis] = [band(750, rate, 0.6), hoogdoor(1500, rate)];
  return lus(5, rate, (t) => {
    const ruis = roze();
    return weg(ruis) * (1 + 0.1 * sinus(1.8, t)) + sis(ruis) * 0.25;
  }, 0.1);
}

/** Elektrische bus: een zachte zoem en ventilatoren. */
export function zoem(rate: number): Golf {
  const roze = rozeRuis(maakToeval(403));
  const lucht = laagdoor(600, rate);
  return lus(4, rate, (t) => sinus(210, t) * 0.09 + sinus(420, t, 1) * 0.06 + sinus(845, t) * 0.018 + lucht(roze()) * 0.45, 0.07);
}

/** Tram: stalen wielen in de straat en een motor die meezingt. */
export function tramwielen(rate: number): Golf {
  const toeval = maakToeval(404);
  const [wit, roze] = [witteRuis(toeval), rozeRuis(toeval)];
  const [staal, straat] = [band(980, rate, 1.4), band(240, rate, 0.8)];
  return lus(5, rate, (t) => staal(wit()) * 0.45 + straat(roze()) * 1.1 + sinus(262, t) * 0.09 + sinus(393, t, 1) * 0.05
    + sinus(787, t) * 0.02, 0.11);
}

/** Metro: hol gerommel met een hoge zoem. */
export function metrowielen(rate: number): Golf {
  const toeval = maakToeval(405);
  const [wit, roze] = [witteRuis(toeval), rozeRuis(toeval)];
  const [hol, rail] = [band(190, rate, 0.9), band(1300, rate, 1.2)];
  return lus(5, rate, (t) => hol(roze()) * 1.4 + rail(wit()) * 0.28
    + sinus(330, t) * 0.07 + sinus(660, t) * 0.05 + sinus(1320, t) * 0.02, 0.11);
}

export function automotor(rate: number): Golf {
  const roze = rozeRuis(maakToeval(406));
  const buik = band(210, rate, 0.9);
  return lus(3.5, rate, (t) => {
    const fase = (t * 28) % 1;
    return buik(roze()) * (0.6 + 0.4 * Math.exp(-fase * 3)) + sinus(84, t) * 0.1 + sinus(168, t) * 0.07;
  }, 0.07);
}

/** Vrijwiel van een fiets: fijne tikjes en een zuchtje band. */
export function vrijwiel(rate: number): Golf {
  const toeval = maakToeval(407);
  const wit = witteRuis(toeval);
  const [tik, band1] = [band(3100, rate, 3), band(700, rate, 0.7)];
  return lus(3, rate, (t) => {
    const ruis = wit();
    return tik(ruis) * Math.exp(-((t * 17) % 1) * 9) * 0.9 + band1(ruis) * 0.16;
  }, 0.06);
}

/** Bus die knielt of zijn deur opent: lucht en een zware zucht omlaag. */
export function busknielt(rate: number, zaad: number): Golf {
  const toeval = maakToeval(410 + zaad);
  const ruis = witteRuis(toeval);
  const [lucht, laag] = [band(1500 * rond(toeval), rate, 0.6), band(280, rate, 1)];
  const sec = 1.7 * rond(toeval, 0.12);
  return opPiek(maakGolf(sec, rate, (t) => {
    const wit = ruis();
    return (lucht(wit) * Math.exp(-t * 2.2) + laag(wit) * 0.8 * Math.exp(-t * 1.4)) * zacht(0, 0.04, t) * zacht(sec, sec * 0.75, t);
  }), rate, 0.4);
}

/** Vouwdeur van een bus: lucht, scharnieren en een rubberen klap. */
export function busdeur(rate: number, zaad: number): Golf {
  const toeval = maakToeval(420 + zaad);
  const ruis = witteRuis(toeval);
  const [lucht, scharnier, klap] = [band(2200, rate, 0.7), band(560 * rond(toeval, 0.15), rate, 3), band(180, rate, 1.2)];
  const eind = 1.05 * rond(toeval, 0.1);
  return opPiek(maakGolf(1.5, rate, (t) => {
    const wit = ruis();
    return lucht(wit) * slag(t, 0.14) * 0.8 + scharnier(wit) * zacht(0.1, 0.4, t) * zacht(eind, eind - 0.2, t) * 0.5
      + klap(wit) * (slag(t - eind, 0.04) + 0.6 * slag(t - eind - 0.09, 0.03)) * 2.2;
  }), rate, 0.42);
}

/** Trambel: twee keer op een gietijzeren bel. */
export function trambel(rate: number): Golf {
  const klok = (u: number) => (u < 0 ? 0 : (sinus(1040, u) + 0.7 * sinus(1712, u) * Math.exp(-u / 0.2)
    + 0.35 * sinus(2790, u) * Math.exp(-u / 0.08))
    * slag(u, 0.38));
  return opPiek(maakGolf(1.7, rate, (t) => (klok(t) + klok(t - 0.26)) * zacht(1.7, 1.4, t)), rate, 0.42);
}

/** Wielen die in een krappe bocht zingen. Gedempt gehouden: echt is het nog scheller. */
export function boogpiep(rate: number): Golf {
  const wit = witteRuis(maakToeval(408));
  const [een, twee, drie] = [band(1290, rate, 60), band(1930, rate, 70), band(2600, rate, 60)];
  const schuur = band(700, rate, 0.8);
  return lus(4, rate, (t) => {
    const ruis = wit();
    const [a, b] = [0.5 + 0.5 * sinus(0.55, t), 0.5 + 0.5 * sinus(0.8, t, 2)];
    return (een(ruis) * a + twee(ruis) * b * 0.8 + drie(ruis) * a * b * 0.4) * 3.6 + schuur(ruis) * 0.25;
  }, 0.07);
}

/** Fietsbel: een veertje dat heen en weer ratelt langs een dun belletje. */
export function fietsbel(rate: number, zaad: number): Golf {
  const toeval = maakToeval(430 + zaad);
  const hz = 2350 * rond(toeval, 0.12);
  const tempo = 17 * rond(toeval, 0.15);
  const tikken = [0, 1, 2, 3, 4.6, 5.6, 6.6, 7.6].map((nr) => nr / tempo);
  return opPiek(maakGolf(1.3, rate, (t) => tikken.reduce((som, begin) => {
    const u = t - begin;
    return u < 0 ? som : som + (sinus(hz, u) + 0.5 * sinus(hz * 1.51, u) + 0.2 * sinus(hz * 2.3, u)) * slag(u, 0.2);
  }, 0) * zacht(1.3, 1, t)), rate, 0.32);
}

/** Een fiets in een rek: rammelend metaal en een ketting. */
export function fietsenrek(rate: number, zaad: number): Golf {
  const toeval = maakToeval(440 + zaad);
  const ruis = witteRuis(toeval);
  const klanken = Array.from({ length: 7 }, (_, nr) => ({
    begin: nr * 0.11 * rond(toeval, 0.5) + 0.02, hz: 500 + toeval() * 1900, uit: 0.02 + toeval() * 0.09, hard: 0.3 + toeval() * 0.7,
  }));
  const metaal = band(2400, rate, 1.5);
  return opPiek(maakGolf(1.2, rate, (t) => klanken.reduce((som, { begin, hz, uit, hard }) => {
    const u = t - begin;
    return u < 0 ? som : som + (sinus(hz, u) * 0.4 + sinus(hz * 2.76, u) * 0.22) * slag(u, uit) * hard;
  }, 0) + metaal(ruis()) * klanken.reduce((som, { begin, hard }) => som + slag(t - begin, 0.012) * hard, 0)), rate, 0.36);
}

/** Dicht portier van een auto of taxi. */
export function autodeur(rate: number, zaad: number): Golf {
  const toeval = maakToeval(450 + zaad);
  const ruis = witteRuis(toeval);
  const [plof, slot] = [band(115 * rond(toeval, 0.15), rate, 1.1), band(1500 * rond(toeval), rate, 2)];
  return opPiek(maakGolf(0.5, rate, (t) => {
    const wit = ruis();
    return plof(wit) * slag(t, 0.06) * 3 + slot(wit) * (slag(t, 0.008) + slag(t - 0.045, 0.012) * 0.7) + sinus(88, t) * slag(t, 0.05) * 0.4;
  }), rate, 0.45);
}
