import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';

/** Kleine afwijking rond 1, zodat elke uitvoering net anders is. */
export const rond = (toeval: () => number, breed = 0.1) => 1 + (toeval() - 0.5) * 2 * breed;
/** Klap die meteen begint en snel uitsterft. */
export const slag = (u: number, uit: number) => (u < 0 ? 0 : Math.exp(-u / uit) * zacht(0, 0.002, u));

/** Kassalade: een veer, een rollende la en een klein belletje. */
export function kassa(rate: number, zaad: number): Golf {
  const toeval = maakToeval(300 + zaad);
  const ruis = witteRuis(toeval);
  const [veer, la, munt] = [band(1900 * rond(toeval), rate, 2), band(520 * rond(toeval), rate, 1), band(4300, rate, 6)];
  const [bel, stop] = [2093 * rond(toeval, 0.03), 0.34 * rond(toeval, 0.15)];
  return opPiek(maakGolf(1.1, rate, (t) => {
    const wit = ruis();
    return veer(wit) * slag(t, 0.012) * 1.6 + la(wit) * zacht(0.02, 0.1, t) * zacht(stop + 0.02, stop - 0.05, t) * 0.5
      + (la(wit) * 1.5 + munt(wit) * 1.4) * slag(t - stop, 0.035)
      + (sinus(bel, t) + 0.4 * sinus(bel * 2.76, t)) * slag(t - 0.04, 0.22) * 0.16;
  }), rate, 0.42);
}

/** Scanner: korte, ronde piep. */
export function scanner(rate: number): Golf {
  return opPiek(maakGolf(0.12, rate, (t) =>
    (sinus(1760, t) + 0.12 * sinus(3520, t)) * zacht(0, 0.005, t) * zacht(0.11, 0.075, t)), rate, 0.35);
}

export function koelkast(rate: number): Golf {
  const roze = rozeRuis(maakToeval(311));
  const lucht = band(420, rate, 0.6);
  return opSterkte(zonderGedreun(maakLus(maakGolf(5, rate, (t) => {
    const tril = 1 + 0.12 * sinus(0.6, t);
    return (sinus(100, t) * 0.24 + sinus(200, t, 1) * 0.12 + sinus(302, t, 2) * 0.04) * tril + lucht(roze()) * 0.45;
  }), rate, 0.4), rate), 0.08);
}

/** Heteluchtoven met een ventilator en zacht tikkend metaal. */
export function oven(rate: number): Golf {
  const toeval = maakToeval(312);
  const [roze, wit] = [rozeRuis(toeval), witteRuis(toeval)];
  const [lucht, tik] = [laagdoor(1100, rate), band(2600, rate, 9)];
  const tikken = Array.from({ length: 9 }, () => toeval() * 5.6);
  return opSterkte(zonderGedreun(maakLus(maakGolf(6, rate, (t) => {
    const klik = tikken.reduce((som, begin) => som + slag(t - begin, 0.006), 0);
    return lucht(roze()) * 0.8 + sinus(147, t) * 0.05 + tik(wit()) * klik * 0.8;
  }), rate, 0.4), rate), 0.08);
}

/** Drie vriendelijke tikjes op een belletje: de broodjes zijn klaar. */
export function ovenbel(rate: number): Golf {
  return opPiek(maakGolf(1.5, rate, (t) => [0, 0.2, 0.4].reduce((som, begin) => {
    const u = t - begin;
    return som + (u < 0 ? 0 : (sinus(1318.5, u) + 0.35 * sinus(1318.5 * 2.7, u) * Math.exp(-u / 0.05)) * slag(u, 0.28));
  }, 0) * zacht(1.5, 1.3, t)), rate, 0.35);
}

export function koffiemolen(rate: number, zaad: number): Golf {
  const toeval = maakToeval(320 + zaad);
  const ruis = witteRuis(toeval);
  const [bonen, motor] = [band(1300 * rond(toeval, 0.15), rate, 0.9), band(310 * rond(toeval), rate, 3)];
  const sec = 2.3 * rond(toeval, 0.2);
  return opPiek(maakGolf(sec, rate, (t) => {
    // Naarmate er minder bonen zijn, draait hij lichter en hoger.
    const leeg = zacht(sec * 0.6, sec * 0.9, t);
    const rammel = 0.65 + 0.35 * sinus(29 + 6 * leeg, t) * sinus(7.3, t);
    return (bonen(ruis()) * rammel * (1 - 0.55 * leeg) + motor(ruis()) * 0.8 + sinus(236, t) * 0.12)
      * zacht(0, 0.12, t) * zacht(sec, sec - 0.25, t);
  }), rate, 0.32);
}

/** Stoompijpje in koude melk: eerst sissend, dan steeds lager en ronder. */
export function stoom(rate: number, zaad: number): Golf {
  const toeval = maakToeval(330 + zaad);
  const ruis = witteRuis(toeval);
  const [sis, melk, rond1] = [hoogdoor(2400, rate), band(900 * rond(toeval, 0.12), rate, 1.4), laagdoor(6500, rate)];
  const sec = 2.8 * rond(toeval, 0.15);
  return opPiek(maakGolf(sec, rate, (t) => {
    const warm = zacht(0.3, sec * 0.8, t);
    const bubbel = 0.7 + 0.3 * sinus(17 - 5 * warm, t) * sinus(2.3, t);
    const wit = ruis();
    return (rond1(sis(wit)) * (0.55 - 0.4 * warm) + melk(wit) * (0.4 + 0.9 * warm) * bubbel)
      * zacht(0, 0.08, t) * zacht(sec, sec - 0.18, t);
  }), rate, 0.3);
}

/** Rolluik: lamellen tikken langs de rail en onderaan een klap. */
export function rolluik(rate: number, zaad: number): Golf {
  const toeval = maakToeval(340 + zaad);
  const ruis = witteRuis(toeval);
  const [lamel, plaat, klap] = [band(1450 * rond(toeval), rate, 1.4), band(430 * rond(toeval), rate, 2.2), band(150, rate, 1)];
  const [EIND, tempo] = [2.9, 15 * rond(toeval, 0.12)];
  return opPiek(maakGolf(3.7, rate, (t) => {
    const fase = (t * tempo * (1 + 0.12 * Math.sin(t * 2.1))) % 1;
    const tik = Math.exp(-fase / 0.22) * zacht(0, 0.15, t) * zacht(EIND + 0.02, EIND - 0.05, t);
    const wit = ruis();
    return (lamel(wit) * 0.6 + plaat(wit) * 0.8) * tik + (klap(wit) * 3 + plaat(wit) * 1.5) * slag(t - EIND, 0.09);
  }), rate, 0.42);
}

/** Winkelbel boven de deur: twee zachte tonen omhoog. */
export function winkelbel(rate: number): Golf {
  const toon = (hz: number, u: number) => (u < 0 ? 0 : (sinus(hz, u) + 0.2 * sinus(hz * 3, u) * Math.exp(-u / 0.08)) * slag(u, 0.3));
  return opPiek(maakGolf(1.3, rate, (t) => (toon(698.46, t) + toon(932.33, t - 0.24)) * zacht(1.3, 1.1, t)), rate, 0.33);
}

/** Geritsel van een papieren tas of een broodzakje. */
export function ritsel(rate: number, zaad: number): Golf {
  const toeval = maakToeval(350 + zaad);
  const ruis = witteRuis(toeval);
  const [papier, laag] = [hoogdoor(1700, rate), band(900, rate, 0.8)];
  const glad = laagdoor(7000, rate);
  const kreuken = Array.from({ length: 16 }, () => (
    { begin: toeval() * 0.85, uit: 0.006 + toeval() * 0.035, hard: 0.25 + toeval() * 0.75 }));
  return opPiek(maakGolf(1, rate, (t) => {
    const kracht = kreuken.reduce((som, { begin, uit, hard }) => som + slag(t - begin, uit) * hard, 0);
    const wit = ruis();
    return (glad(papier(wit)) * 0.7 + laag(wit) * 0.5) * kracht * zacht(1, 0.9, t);
  }), rate, 0.3);
}

/** Schuifdeuren van een winkel: een zucht en rubber dat dichtvalt. */
export function winkeldeur(rate: number, zaad: number): Golf {
  const toeval = maakToeval(360 + zaad);
  const ruis = witteRuis(toeval);
  const [zucht, rubber] = [band(620 * rond(toeval, 0.15), rate, 0.7), band(170, rate, 1.4)];
  const eind = 0.95 * rond(toeval, 0.08);
  return opPiek(maakGolf(1.3, rate, (t) => {
    const wit = ruis();
    return zucht(wit) * zacht(0, 0.25, t) * zacht(eind, eind - 0.35, t) * 0.7 + rubber(wit) * slag(t - eind, 0.045) * 1.6;
  }), rate, 0.33);
}

/** Glazen deur van een koelvitrine: het rubber laat los en de koude lucht komt eruit. */
export function koeldeur(rate: number, zaad: number): Golf {
  const toeval = maakToeval(370 + zaad);
  const ruis = witteRuis(toeval);
  const [rubber, kou, klap] = [band(420 * rond(toeval), rate, 1.6), band(1500, rate, 0.6), band(160, rate, 1.2)];
  const dicht = 0.95 * rond(toeval, 0.08);
  return opPiek(maakGolf(1.3, rate, (t) => {
    const wit = ruis();
    return rubber(wit) * slag(t, 0.04) * 1.4 + kou(wit) * zacht(0.02, 0.2, t) * zacht(dicht, 0.4, t) * 0.25
      + (klap(wit) * 2 + rubber(wit)) * slag(t - dicht, 0.045);
  }), rate, 0.36);
}

/** Betaald: twee vriendelijke tonen omhoog. Eigen wijsje, niet dat van een winkelketen. */
export function betaald(rate: number): Golf {
  const toon = (hz: number, u: number) => (u < 0 ? 0 : (sinus(hz, u) + 0.15 * sinus(hz * 2, u)) * slag(u, 0.12));
  return opPiek(maakGolf(0.6, rate, (t) => (toon(1174.66, t) + toon(1567.98, t - 0.12)) * zacht(0.6, 0.5, t)), rate, 0.33);
}

/** Dit lukt niet: twee lage, korte tonen. */
export function mislukt(rate: number): Golf {
  const toon = (u: number) => (sinus(311, u) + 0.3 * sinus(933, u)) * zacht(0, 0.008, u) * zacht(0.15, 0.12, u);
  return opPiek(maakGolf(0.42, rate, (t) => toon(t) + (t > 0.22 ? toon(t - 0.22) : 0)), rate, 0.33);
}
