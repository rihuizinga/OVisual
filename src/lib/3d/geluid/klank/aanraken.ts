import {
  band, hoogdoor, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, zonderGedreun, type Golf,
} from './dsp';
import { rond, slag } from './winkel';

type Toeval = () => number;
type Stroomvorm = (wit: number, roze: number, t: number) => number;
/** Zet per uitvoering de filters klaar; `vorm` krijgt witte ruis en de tijd. */
function klank(rate: number, sec: number, zaad: number, piek: number, bouw: (toeval: Toeval) => (wit: number, t: number) => number): Golf {
  const toeval = maakToeval(zaad);
  const ruis = witteRuis(toeval);
  const vorm = bouw(toeval);
  return opPiek(maakGolf(sec, rate, (t) => vorm(ruis(), t) * zacht(sec, sec * 0.9, t)), rate, piek);
}

function stroom(rate: number, sec: number, zaad: number, sterkte: number, bouw: () => Stroomvorm): Golf {
  const toeval = maakToeval(zaad);
  const [wit, roze] = [witteRuis(toeval), rozeRuis(toeval)];
  const vorm = bouw();
  return opSterkte(zonderGedreun(maakLus(maakGolf(sec, rate, (t) => vorm(wit(), roze(), t)), rate, 0.4), rate), sterkte);
}

/** Draaigrendel: twee droge klikken. */
export const slot = (rate: number, zaad: number) => klank(rate, 0.35, 600 + zaad, 0.38, (toeval) => {
  const [klik, bout] = [band(2300 * rond(toeval), rate, 3), band(650 * rond(toeval), rate, 2)];
  const tweede = 0.12 * rond(toeval, 0.2);
  return (wit, t) => klik(wit) * (slag(t, 0.006) + slag(t - tweede, 0.009)) + bout(wit) * slag(t - tweede, 0.03) * 1.8;
});

/** Vacuümtoilet: even niets, dan een harde zuigende hap lucht. */
export const vacuum = (rate: number, zaad: number) => klank(rate, 2.6, 610 + zaad, 0.55, (toeval) => {
  const [lucht, keel, hoog] = [band(900 * rond(toeval), rate, 0.6), band(260, rate, 1.6), hoogdoor(3000, rate)];
  return (wit, t) => {
    const hap = zacht(0.35, 0.42, t) * Math.exp(-Math.max(0, t - 0.7) / 0.32);
    const water = zacht(0.02, 0.2, t) * zacht(0.5, 0.3, t) * 0.18;
    const na = zacht(0.9, 1.3, t) * Math.exp(-Math.max(0, t - 1.3) / 0.5) * 0.14;
    return lucht(wit) * (hap * 1.4 + water + na) + keel(wit) * hap * 2 + hoog(wit) * hap * 0.3;
  };
});

/** Water uit een kraan in een kom. */
export const kraan = (rate: number) => stroom(rate, 4, 603, 0.07, () => {
  const [straal, kom] = [band(2600, rate, 0.7), band(620, rate, 1)];
  return (wit, roze, t) => straal(wit) * 0.5 + kom(roze) * (0.8 + 0.2 * sinus(6.25, t) * sinus(2.5, t));
});

/** Zeeppompje: indrukken, een klodder en terugveren. */
export const zeep = (rate: number, zaad: number) => klank(rate, 0.6, 620 + zaad, 0.3, (toeval) => {
  const [veer, klodder] = [band(1700 * rond(toeval), rate, 2), band(480 * rond(toeval), rate, 2.5)];
  return (wit, t) => veer(wit) * (slag(t, 0.015) + slag(t - 0.36, 0.02) * 0.7)
    + klodder(wit) * zacht(0.05, 0.12, t) * zacht(0.3, 0.2, t) * (0.6 + 0.4 * sinus(31, t)) * 1.3;
});

/** Handdroger: harde warme lucht. */
export const droger = (rate: number) => stroom(rate, 4, 604, 0.12, () => {
  const [lucht, sis] = [band(700, rate, 0.6), band(2900, rate, 0.8)];
  return (wit, roze, t) => lucht(roze) * 1.1 + sis(wit) * 0.35 + sinus(420, t) * 0.05 + sinus(840, t) * 0.025;
});

/** Rol wc-papier: de rol draait en het papier scheurt. */
export const papierrol = (rate: number, zaad: number) => klank(rate, 1.1, 630 + zaad, 0.32, (toeval) => {
  const [rol, scheur] = [band(420 * rond(toeval), rate, 2), hoogdoor(2200, rate)];
  const tempo = 11 * rond(toeval, 0.2);
  return (wit, t) => rol(wit) * Math.exp(-((t * tempo) % 1) * 5) * zacht(0, 0.05, t) * zacht(0.65, 0.5, t) * 1.5
    + scheur(wit) * zacht(0.7, 0.76, t) * zacht(0.95, 0.85, t) * (0.6 + 0.4 * Math.sin(t * 640)) * 0.6;
});

/** Klepje van een prullenbak dat dichtvalt. */
export const klep = (rate: number, zaad: number) => klank(rate, 0.6, 640 + zaad, 0.4, (toeval) => {
  const [plaat, dof] = [900 * rond(toeval, 0.12), band(330, rate, 1.4)];
  const na = 0.13 * rond(toeval, 0.2);
  return (wit, t) => [0, na, na * 1.6].reduce((som, begin, nr) =>
    som + (sinus(plaat, t) * 0.3 + sinus(plaat * 2.4, t) * 0.12 + dof(wit) * 0.9) * slag(t - begin, 0.045) * 0.5 ** nr, 0);
});

/** Iets lichts valt in een bak met een zak erin. */
export const afval = (rate: number, zaad: number) => klank(rate, 0.6, 650 + zaad, 0.36, (toeval) => {
  const [zak, bodem] = [band(2400 * rond(toeval, 0.2), rate, 0.8), band(210 * rond(toeval), rate, 1.3)];
  return (wit, t) => zak(wit) * (slag(t, 0.05) + slag(t - 0.09, 0.03) * 0.6) + bodem(wit) * slag(t - 0.07, 0.05) * 2;
});

/** Klaptafeltje: scharnier en een plastic tik. */
export const klaptafel = (rate: number, zaad: number) => klank(rate, 0.7, 660 + zaad, 0.36, (toeval) => {
  const [piep, tik] = [band(1150 * rond(toeval), rate, 9), band(540 * rond(toeval), rate, 1.6)];
  return (wit, t) => piep(wit) * zacht(0, 0.1, t) * zacht(0.4, 0.3, t) * 0.7 + tik(wit) * slag(t - 0.42, 0.035) * 2.2;
});

/** Knop die indrukt en terugkomt. */
export const knop = (rate: number, zaad: number) => klank(rate, 0.2, 670 + zaad, 0.3, (toeval) => {
  const tik = band(1500 * rond(toeval), rate, 2);
  return (wit, t) => tik(wit) * (slag(t, 0.008) + slag(t - 0.085, 0.006) * 0.6);
});

/** Schakelaartje van een leeslampje. */
export const schakelaar = (rate: number, zaad: number) => klank(rate, 0.12, 680 + zaad, 0.26, (toeval) => {
  const tik = band(3300 * rond(toeval), rate, 2.5);
  return (wit, t) => tik(wit) * slag(t, 0.006);
});

/** Kaartje dat uit een automaat schuift: motortje, snijden, in het bakje. */
export const kaartje = (rate: number, zaad: number) => klank(rate, 1.6, 690 + zaad, 0.33, (toeval) => {
  const [motor, mes, bak] = [band(1250 * rond(toeval), rate, 5), hoogdoor(2500, rate), band(700, rate, 1.6)];
  return (wit, t) => (motor(wit) * 0.8 + sinus(312, t) * 0.12) * zacht(0, 0.03, t) * zacht(1.02, 0.98, t) * (0.7 + 0.3 * sinus(24, t))
    + mes(wit) * slag(t - 1.06, 0.02) + bak(wit) * slag(t - 1.22, 0.03) * 1.6;
});

/** Watertappunt: water in een fles, dat steeds hoger klinkt. */
export const watertap = (rate: number, zaad: number) => klank(rate, 3.2, 700 + zaad, 0.32, (toeval) => {
  const [straal, diep, vol] = [band(2300 * rond(toeval), rate, 0.8), band(420 * rond(toeval), rate, 4), band(980, rate, 4)];
  return (wit, t) => {
    const hoe = zacht(0.2, 2.9, t);
    return (straal(wit) * 0.3 + diep(wit) * (1 - hoe) * 1.6 + vol(wit) * hoe * 1.6) * zacht(0, 0.08, t) * zacht(3.05, 2.95, t);
  };
});

/** Deurtje van een kluis: metaal op metaal en een elektrisch slot. */
export const kluis = (rate: number, zaad: number) => klank(rate, 0.9, 710 + zaad, 0.42, (toeval) => {
  const [hz, dof] = [410 * rond(toeval), band(240, rate, 1.4)];
  return (wit, t) => dof(wit) * slag(t, 0.05) * 2 + (sinus(hz, t) * 0.3 + sinus(hz * 2.3, t) * 0.2) * slag(t, 0.12)
    + (sinus(120, t) * 0.4 + dof(wit)) * zacht(0.4, 0.42, t) * zacht(0.55, 0.52, t) * 0.5;
});

/** Gewone wc-deur met een klink. */
export const klink = (rate: number, zaad: number) => klank(rate, 1, 720 + zaad, 0.4, (toeval) => {
  const [tik, hout] = [band(1900 * rond(toeval), rate, 2.5), band(190 * rond(toeval), rate, 1.3)];
  return (wit, t) => tik(wit) * (slag(t, 0.012) + slag(t - 0.62, 0.012) * 0.8) + hout(wit) * slag(t - 0.6, 0.07) * 2.4;
});

/** Natte dweil over de vloer, heen en weer. */
export const dweil = (rate: number) => stroom(rate, 4, 605, 0.05, () => {
  const [nat, vezel] = [band(1300, rate, 0.8), band(480, rate, 1)];
  return (wit, roze, t) => {
    const veeg = Math.abs(sinus(0.5, t)) ** 0.7;
    return (nat(wit) * 0.5 + vezel(roze) * 0.8) * (0.15 + veeg);
  };
});

/** Schoonmaakkar: vier wieltjes en een rammelende emmer. */
export const kar = (rate: number) => stroom(rate, 5, 606, 0.08, () => {
  const [wiel, emmer] = [band(360, rate, 0.9), band(1750, rate, 7)];
  return (wit, roze, t) => wiel(roze) * (1 + 0.3 * sinus(5.2, t)) + emmer(wit) * Math.exp(-((t * 3.4) % 1) * 9) * 1.1;
});

/** Stofzuiger. */
export const stofzuiger = (rate: number) => stroom(rate, 4, 607, 0.1, () => {
  const [lucht, mond] = [band(1100, rate, 0.6), laagdoor(500, rate)];
  return (wit, roze, t) => lucht(wit) * 0.5 + mond(roze) * 0.7 + sinus(235, t) * 0.14 + sinus(470, t, 1) * 0.08 + sinus(940, t) * 0.03;
});
