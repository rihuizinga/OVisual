import {
  BOVENLUIK, DOF_GOUD, DONKER_GLAS, GOUD, GROEN_GLAS, KRUISSTEEN, LIJSTSTEEN, ONDERLUIK, SMEEDIJZER, STEEN_ONDER,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { schelp, strook } from '../vorm/sieraad';
import type { Gat, Punt2, Verf } from '../vorm/typen';
import { opMuur, opPlek, plaat, rechthoek } from '../vorm/vormen';
import { LAGEN, TUSSEN } from './maten';

export interface Raam {
  x: number;
  breed: number;
  /** Breedte van één luik. */
  luik: number;
  /** Onder is dit raam korter, met een vergulde schelp erboven. */
  schelp?: boolean;
}
const LUIKEN: readonly Verf[] = [ONDERLUIK, BOVENLUIK];
const GLAS: readonly Verf[] = [DONKER_GLAS, GROEN_GLAS];

const hoogte = ({ schelp: kort }: Raam, laag: number) => LAGEN[laag]!.hoog - (kort && laag === 0 ? 0.95 : 0);

export const raamgat = (raam: Raam, laag: number): Gat => {
  const { x, breed } = raam;
  const [{ y }, hoog] = [LAGEN[laag]!, hoogte(raam, laag)];
  return { omtrek: rechthoek(x, y, breed, hoog), diep: 0.32, vulling: GLAS[laag]!, dag: KRUISSTEEN };
};

/** Stenen kruis in het glas, een brede lichte omlijsting en een luik aan elke kant van de onderste helft. */
export function bouwRaam(m: Metselaar, raam: Raam, laag: number, fijn: boolean, sier = true) {
  const { x, breed, luik } = raam;
  const [{ y }, hoog] = [LAGEN[laag]!, hoogte(raam, laag)];
  const [half, tussen, rood] = [breed / 2, y + hoog * TUSSEN, LUIKEN[laag]!];
  const luikplek = (kant: number) => x + kant * (half + luik / 2 + 0.02);
  if (!fijn) {
    for (const kant of [-1, 1]) plaat(m, rechthoek(luikplek(kant), y, luik, tussen - y), 0, 0.1, rood);
    return;
  }
  opMuur(m, [x - 0.08, y, -0.3], [x + 0.08, y + hoog, -0.08], KRUISSTEEN);
  opMuur(m, [x - half, tussen - 0.08, -0.3], [x + half, tussen + 0.08, -0.06], KRUISSTEEN);
  // De omlijsting ligt boven de luiken open; onder zit hij erachter.
  for (const kant of [-1, 1]) {
    const [a, b] = [x + kant * half, x + kant * (half + 0.17)];
    opMuur(m, [Math.min(a, b), tussen, 0], [Math.max(a, b), y + hoog, 0.1], KRUISSTEEN);
    luikje(m, luikplek(kant), y, luik, tussen - y - 0.02, rood, sier);
  }
  opMuur(m, [x - half - 0.2, y - 0.2, 0], [x + half + 0.2, y, 0.24], KRUISSTEEN);
  if (!sier) return;
  if (laag === 0 && raam.schelp) return schelpvak(m, x, y + hoog + 0.12, half + 0.18);
  if (laag === 0) return waaier(m, x, y + hoog, half + 0.2);
  opMuur(m, [x - half - 0.2, y + hoog, 0], [x + half + 0.2, y + hoog + 0.12, 0.16], KRUISSTEEN);
  sierstuk(m, x, y + hoog + 0.12, breed);
  // In de bovenste helft zit een rond figuur in het glas in lood.
  m.laag('klein', () => [-1, 1].forEach((kant) => {
    ring(m, x + kant * half * 0.52, (tussen + y + hoog) / 2 + 0.03, Math.min(0.26, half * 0.36));
  }));
}

/** Luik met klampen, en aan het plein ook een rand; de randen vangen licht, zodat het geen platte rode vlek is. */
function luikje(m: Metselaar, x: number, y: number, breed: number, hoog: number, rood: Verf, rand: boolean) {
  const half = breed / 2;
  opMuur(m, [x - half, y, 0.05], [x + half, y + hoog, 0.12], rood);
  klampen(m, x, y, half, hoog, rood, rand);
}

/** Klampen op een luik, en een opstaande rand langs de zijkanten. */
function klampen(m: Metselaar, x: number, y: number, half: number, hoog: number, rood: Verf, rand: boolean) {
  for (const deel of [0, 0.46, 0.92]) opMuur(m, [x - half, y + hoog * deel, 0.12], [x + half, y + hoog * (deel + 0.08), 0.16], rood);
  if (!rand) return;
  for (const kant of [-1, 1]) {
    const plek = x + kant * (half - 0.04);
    opMuur(m, [plek - 0.04, y, 0.12], [plek + 0.04, y + hoog, 0.16], rood);
  }
}

/** Waaier van stenen boven een onderraam; om en om dikker, met een hoge sluitsteen in het midden. */
function waaier(m: Metselaar, x: number, y: number, half: number) {
  const aantal = 7;
  const punt = (i: number, hoog: number): Punt2 => {
    const deel = (i / aantal) * 2 - 1;
    return [x + deel * (half + hoog * 0.55), y + hoog];
  };
  for (let i = 0; i < aantal; i++) {
    const sluit = i === (aantal - 1) / 2;
    const hoog = sluit ? 0.72 : 0.5;
    plaat(m, [punt(i, 0), punt(i + 1, 0), punt(i + 1, hoog), punt(i, hoog)], 0, sluit ? 0.26 : 0.1 + (i % 2) * 0.05, STEEN_ONDER);
  }
}

/** Omlijst vak met een grote gouden schelp, naast de ingang. */
function schelpvak(m: Metselaar, x: number, y: number, half: number) {
  plaat(m, rechthoek(x, y, half * 2, 1.2), 0, 0.1, LIJSTSTEEN);
  for (const kant of [-1, 1]) opMuur(m, [x + kant * half - 0.07, y, 0], [x + kant * half + 0.07, y + 1.2, 0.2], KRUISSTEEN);
  for (const hoog of [y, y + 1.08]) opMuur(m, [x - half, hoog, 0], [x + half, hoog + 0.12, 0.2], KRUISSTEEN);
  m.in(opPlek(x, y + 0.26, 0.1), () => schelp(m, 0.52, 0.24, GOUD));
}

/** Donkere waaier met een gouden schelp, boven de bovenramen. */
function sierstuk(m: Metselaar, x: number, y: number, breed: number) {
  const straal = Math.min(0.66, breed * 0.45);
  const rond = Array.from({ length: 9 }, (_, i): Punt2 => {
    const h = (i / 8) * Math.PI;
    return [x + Math.cos(h) * straal * 1.3, y + Math.sin(h) * straal];
  });
  plaat(m, rond, 0, 0.1, LIJSTSTEEN);
  m.in(opPlek(x, y + 0.03, 0.1), () => schelp(m, straal * 0.66, 0.12, DOF_GOUD, 5));
}

function ring(m: Metselaar, x: number, y: number, straal: number) {
  const rond = Array.from({ length: 9 }, (_, i): Punt2 => {
    const h = (i / 8) * 2 * Math.PI;
    return [x + Math.cos(h) * straal, y + Math.sin(h) * straal * 1.25];
  });
  plaat(m, strook(rond, 0.035), -0.3, -0.3, SMEEDIJZER);
}
