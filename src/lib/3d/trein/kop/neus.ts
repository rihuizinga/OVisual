import type { Romp } from '../treinGeometrie';
import { PIXELS_PER_METER, type Front, type Treinvorm } from '../treinvorm';

/** Tot zover van elk uiteinde trekken we de omtrek glad. */
const NEUS_M = 6;
/** Zoveel punten van de tekening mag de omtrek daarbij opschuiven. */
const SPELING = 2;

/** De tekening springt per punt, bijna vijf centimeter. Bij de neus trekken we de omtrek strak tot één vloeiende boog. */
function trekGlad(waarden: number[], van: number, tot: number): number[] {
  const uit = [...waarden];
  for (const stap of [8, 4, 2, 1]) {
    for (let keer = 0; keer < 12; keer++) {
      const oud = [...uit];
      for (let i = van + 1; i < tot - 1; i++) {
        const sprong = Math.min(stap, i - van, tot - 1 - i);
        const midden = (oud[i - sprong]! + oud[i + sprong]!) / 2;
        uit[i] = Math.max(waarden[i]! - SPELING, Math.min(waarden[i]! + SPELING, midden));
      }
    }
  }
  return uit;
}

/** Dezelfde trein met een gladde neus aan beide kanten. */
export function gladdeNeus(vorm: Treinvorm): Treinvorm {
  const diep = Math.min(Math.round(NEUS_M * PIXELS_PER_METER), Math.floor(vorm.breedte / 2));
  const glad = (rand: number[]) => trekGlad(trekGlad(rand, 0, diep), rand.length - diep, rand.length);
  return { ...vorm, boven: glad(vorm.boven), onder: glad(vorm.onder) };
}

/** Lost een klein stelsel vergelijkingen op, met vegen. */
function losOp(stelsel: number[][]): number[] {
  const n = stelsel.length;
  for (let k = 0; k < n; k++) {
    const beste = stelsel.slice(k).reduce((b, rij, i) => (Math.abs(rij[k]!) > Math.abs(stelsel[b]![k]!) ? k + i : b), k);
    [stelsel[k], stelsel[beste]] = [stelsel[beste]!, stelsel[k]!];
    const spil = stelsel[k]!;
    for (let r = 0; r < n; r++) {
      if (r === k) continue;
      const deel = stelsel[r]![k]! / spil[k]!;
      for (let c = k; c <= n; c++) stelsel[r]![c]! -= deel * spil[c]!;
    }
  }
  return stelsel.map((rij, i) => rij[n]! / rij[i]!);
}

/** Machten van hoogte en breedte waaruit de bolling bestaat; links en rechts zijn gelijk, dus de breedte telt alleen even. */
const MACHTEN = [0, 1, 2, 3].flatMap((h) => [0, 2, 4].map((b) => [h, b] as const));
/** De ruit ligt net voor de bak, ook waar die iets boller is. */
const [VOOR, MEEST] = [0.015, 0.08];

export interface Bolling {
  /** Hoe ver het glas van het uiteinde van de trein af ligt. */
  diepte: (opzij: number, hoogte: number) => number;
  /** Hoe snel dat verandert, opzij en omhoog; daaruit volgt de richting waarin het glas glanst. */
  helling: (opzij: number, hoogte: number) => [number, number];
}

/** Eén vloeiende bolling die zo goed mogelijk over de neus past, zonder knikken. */
export function pasBolling(romp: Romp, { ruit: [laag, hoog] }: Front, half: number, achter: boolean): Bolling {
  const schaal = (opzij: number, hoogte: number) => [opzij / half, (2 * (hoogte - laag)) / (hoog - laag) - 1] as const;
  const termen = (opzij: number, hoogte: number) => {
    const [b, h] = schaal(opzij, hoogte);
    return MACHTEN.map(([mh, mb]) => h ** mh * b ** mb);
  };
  const metingen = Array.from({ length: 13 * 9 }, (_, i) => {
    const [opzij, hoogte] = [(half * (i % 9)) / 8, laag + ((hoog - laag) * Math.floor(i / 9)) / 12];
    const langs = romp.front(hoogte, opzij, achter);
    return { rij: termen(opzij, hoogte), diep: achter ? romp.lengte - langs : langs };
  });
  const factoren = losOp(MACHTEN.map((_, r) => [
    ...MACHTEN.map((__, c) => metingen.reduce((som, { rij }) => som + rij[r]! * rij[c]!, r === c ? 1e-6 : 0)),
    metingen.reduce((som, { rij, diep }) => som + rij[r]! * diep, 0),
  ]));
  const gewogen = (rij: number[]) => rij.reduce((som, term, i) => som + term * factoren[i]!, 0);
  const steektUit = Math.max(0, ...metingen.map(({ rij, diep }) => gewogen(rij) - diep));
  const naarVoren = VOOR + Math.min(MEEST, steektUit);
  const diepte = (opzij: number, hoogte: number) => gewogen(termen(opzij, hoogte)) - naarVoren;
  const D = 0.002;
  return {
    diepte,
    helling: (opzij, hoogte) => [
      (diepte(opzij + D, hoogte) - diepte(opzij - D, hoogte)) / (2 * D), (diepte(opzij, hoogte + D) - diepte(opzij, hoogte - D)) / (2 * D),
    ],
  };
}
