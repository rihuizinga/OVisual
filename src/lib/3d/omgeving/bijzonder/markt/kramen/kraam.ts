import {
  BLAD, DOEK_BLAUW, DOEK_GEEL, DOEK_WIT, GEELGROEN, HOUT, METAAL, OKER, ORGELGROEN, ORGELROOM, ORGELSCHELP, PIJPHOUT,
  ROOD, ROOM, UNIFORM,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Plek3, Verf } from '../vorm/typen';
import { blok, opPlek, veelhoek, zuil } from '../vorm/vormen';
import { KRAAM, type Soort } from './maten';

/** Wat er in de zes vakken op tafel ligt, van links naar rechts. */
const WAREN: Readonly<Record<Soort, readonly Verf[]>> = {
  groente: [ORGELSCHELP, BLAD, ROOD, GEELGROEN, DOEK_GEEL, BLAD],
  kaas: [DOEK_GEEL, OKER, DOEK_GEEL, DOEK_GEEL, ROOD, OKER],
  brood: [OKER, PIJPHOUT, HOUT, OKER, ORGELROOM, PIJPHOUT],
  stof: [DOEK_BLAUW, DOEK_WIT, ROOD, UNIFORM, GEELGROEN, DOEK_BLAUW],
};
const DOEK: Readonly<Record<Soort, Verf>> = { groente: ORGELGROEN, kaas: DOEK_GEEL, brood: ROOD, stof: DOEK_BLAUW };
const { breed, diep, hoog, nok, luifel, tafel } = KRAAM;
const [HALF, VAK, BANEN] = [breed / 2 - 0.05, (breed - 0.3) / 6, 6];
/** Tafel van achter naar voor; de waren liggen schuin, zodat je ze ziet. */
const [ACHTER, VOOR, OP] = [0.1, 0.85, 0.2];

const vakx = (i: number) => (i - 2.5) * VAK;

/** Vlak dat je van twee kanten ziet. */
function doek(m: Metselaar, hoeken: readonly Plek3[], verf: Verf) {
  m.vlak(hoeken, verf);
  m.vlak([...hoeken].reverse(), verf);
}

/** Gestreept dak met een overstek aan de voorkant en een rand eraan. */
function dak(m: Metselaar, kleur: Verf) {
  const stap = (2 * HALF) / BANEN;
  const voor = diep / 2 + luifel;
  for (let i = 0; i < BANEN; i++) {
    const [x0, x1] = [-HALF + i * stap, -HALF + (i + 1) * stap];
    const verf = i % 2 ? DOEK_WIT : kleur;
    m.vlak([[x0, hoog - 0.1, voor], [x1, hoog - 0.1, voor], [x1, nok, 0], [x0, nok, 0]], verf);
    m.vlak([[x1, hoog, -diep / 2], [x0, hoog, -diep / 2], [x0, nok, 0], [x1, nok, 0]], verf);
    doek(m, [[x0, hoog - 0.34, voor], [x1, hoog - 0.34, voor], [x1, hoog - 0.1, voor], [x0, hoog - 0.1, voor]], verf);
  }
  // De onderkant van het doek is niet gestreept.
  m.vlak([[-HALF, nok - 0.01, 0], [HALF, nok - 0.01, 0], [HALF, hoog - 0.11, voor], [-HALF, hoog - 0.11, voor]], DOEK_WIT);
  m.vlak([[-HALF, hoog - 0.01, -diep / 2], [HALF, hoog - 0.01, -diep / 2], [HALF, nok - 0.01, 0], [-HALF, nok - 0.01, 0]], DOEK_WIT);
}

/** Alleen voor de schaduw: het dak, de achterwand en de tafel, zonder strepen en waren. */
function bouwSchaduw(m: Metselaar) {
  const voor = diep / 2 + luifel;
  m.vlak([[-HALF, hoog - 0.34, voor], [HALF, hoog - 0.34, voor], [HALF, nok, 0], [-HALF, nok, 0]], DOEK_WIT);
  m.vlak([[HALF, 0.05, -diep / 2], [-HALF, 0.05, -diep / 2], [-HALF, nok, 0], [HALF, nok, 0]], DOEK_WIT);
  blok(m, [-HALF + 0.08, 0.06, ACHTER], [HALF - 0.08, tafel, VOOR], ROOM);
}

/** De kraam zelf, met de waren als gekleurde bergjes. Hij kijkt naar voren (z). */
export function bouwKraam(m: Metselaar, soort: Soort) {
  m.laag('ver', () => bouwSchaduw(m));
  m.laag('klein', () => bouwBeeld(m, soort));
}

function bouwBeeld(m: Metselaar, soort: Soort) {
  dak(m, DOEK[soort]);
  for (const x of [-HALF + 0.03, HALF - 0.03]) for (const z of [-diep / 2 + 0.05, diep / 2 - 0.05]) {
    zuil(m, veelhoek(3, 0.02, x, z), 0, hoog + 0.05, METAAL, { dek: null });
  }
  doek(m, [[-HALF, 0.05, -diep / 2], [HALF, 0.05, -diep / 2], [HALF, hoog, -diep / 2], [-HALF, hoog, -diep / 2]], DOEK_WIT);
  // Kleed tot vlak boven de grond.
  blok(m, [-HALF + 0.08, 0.06, ACHTER - 0.05], [HALF - 0.08, tafel, VOOR + 0.05], ROOM, HOUT);
  WAREN[soort].forEach((verf, i) => {
    const [x0, x1] = [vakx(i) - VAK * 0.45, vakx(i) + VAK * 0.45];
    const [laag, top] = [tafel + 0.07, tafel + 0.07 + OP];
    m.vlak([[x0, laag, VOOR], [x1, laag, VOOR], [x1, top, ACHTER], [x0, top, ACHTER]], verf);
    m.vlak([[x0, tafel, VOOR], [x1, tafel, VOOR], [x1, laag, VOOR], [x0, laag, VOOR]], HOUT);
    for (const [x, kant] of [[x0, -1], [x1, 1]] as const) {
      const zij: Plek3[] = [[x, tafel, ACHTER], [x, tafel, VOOR], [x, laag, VOOR], [x, top, ACHTER]];
      m.vlak(kant < 0 ? zij : zij.reverse(), HOUT);
    }
  });
  if (soort === 'stof') bouwKleding(m);
}

/** Truien aan een stang achter in de kraam. */
function bouwKleding(m: Metselaar) {
  blok(m, [-HALF, 1.93, -0.52], [HALF, 1.96, -0.49], METAAL);
  WAREN.stof.forEach((verf, i) => {
    const [x, z] = [vakx(i), -0.5];
    const trui: Plek3[] = [
      [x - 0.17, 1.2, z], [x + 0.17, 1.2, z], [x + 0.17, 1.65, z], [x + 0.29, 1.5, z],
      [x + 0.29, 1.72, z], [x + 0.1, 1.93, z], [x - 0.1, 1.93, z], [x - 0.29, 1.72, z], [x - 0.29, 1.5, z], [x - 0.17, 1.65, z],
    ];
    m.vlak(trui, verf, [[0, 1, 2], [0, 2, 9], [2, 3, 4], [2, 4, 5], [9, 2, 5], [9, 5, 6], [9, 6, 7], [9, 7, 8]]);
  });
}

/** Eén stuk koopwaar, dat op nul ligt. */
const STUK: Readonly<Record<Soort, (m: Metselaar, verf: Verf, nr: number) => void>> = {
  groente: (m, verf) => m.rond([[0.055, 0.02], [0.045, 0.065], [0.003, 0.095]], 5, verf),
  kaas: (m, verf) => m.rond([[0.1, 0], [0.13, 0.05], [0.1, 0.1], [0.002, 0.1]], 8, verf),
  brood: (m, verf, nr) => m.in(opPlek(0, 0, 0, 80 + 20 * Math.sin(nr * 4)), () =>
    zuil(m, [[-0.1, 0.05], [0.1, 0.05], [0.13, 0], [0.1, -0.05], [-0.1, -0.05], [-0.13, 0]], 0, 0.09, verf, { krimp: 0.75 })),
  stof: (m, verf) => blok(m, [-0.12, 0, -0.1], [0.12, 0.07, 0.1], verf),
};
/** Stukken naast elkaar en achter elkaar in één vak. */
const RASTER: Readonly<Record<Soort, readonly [number, number]>> = { groente: [4, 4], kaas: [2, 3], brood: [2, 5], stof: [2, 3] };

/** Losse waren boven op de bergjes, voor als je bij de kraam staat. */
export function bouwWaren(m: Metselaar, soort: Soort) {
  const [naast, achter] = RASTER[soort];
  WAREN[soort].forEach((verf, i) => {
    for (let a = 0; a < naast; a++) for (let b = 0; b < achter; b++) {
      const deel = (b + 0.5) / achter;
      const x = vakx(i) + ((a + 0.5) / naast - 0.5) * VAK * 0.86;
      const y = tafel + 0.07 + OP * (1 - deel) - 0.012 + 0.008 * Math.sin(a * 7 + b * 5 + i);
      m.in(opPlek(x, y, ACHTER + (VOOR - ACHTER) * deel), () => STUK[soort](m, verf, a + b * 3 + i));
    }
  });
}
