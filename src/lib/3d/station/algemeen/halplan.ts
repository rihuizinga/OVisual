import type { Punt } from '../../spoor/spoorpad';
import type { Stationskaart } from './meetKaart';

/** Hal boven de sporen: een recht vlak in het stelsel van het station. */
export interface Halplan {
  y: number;
  /** Dwars op de sporen en langs de sporen, van laag naar hoog. */
  v: readonly [number, number];
  u: readonly [number, number];
}

const RUIM_M = 4;
/** Zoveel mag een pad op hal-hoogte afwijken. */
const VLAK_M = 0.1;
/** Staan rijen trappen verder uit elkaar, dan hoort de volgende rij bij een andere brug. */
const RIJ_M = 25;
/** Een winkel zo ver buiten de trappen hoort nog bij de hal. */
const WINKEL_M = 14;
/** Met minder winkels is het een loopbrug en geen hal. */
const MIN_WINKELS = 5;
const BUITEN_PERRONS_M = 25;

const uiterste = (getallen: readonly number[]): [number, number] => [Math.min(...getallen), Math.max(...getallen)];

/** Trappen die van een perron naar een verdieping erboven gaan, verdeeld in rijen langs het spoor. */
function rijenTrappen({ trappen, stelsel, perronY }: Stationskaart): { y: number; punten: Punt[] }[] {
  const op = trappen
    .filter(({ lijn }) => Math.abs(lijn[0]![1] - perronY) < 0.5 && lijn.at(-1)![1] > perronY + 2)
    .map(({ lijn }) => ({ y: lijn.at(-1)![1], punten: lijn.map(([x, , z]) => stelsel.naarLokaal([x, z])) }))
    .toSorted((a, b) => a.punten.at(-1)![1] - b.punten.at(-1)![1]);
  const rijen: { y: number; punten: Punt[]; eind: number }[] = [];
  for (const { y, punten } of op) {
    const [rij, eind] = [rijen.at(-1), punten.at(-1)![1]];
    if (rij && eind - rij.eind < RIJ_M && Math.abs(rij.y - y) < 0.5) {
      rij.punten.push(...punten);
      rij.eind = eind;
    } else rijen.push({ y, punten: [...punten], eind });
  }
  return rijen;
}

/**
 * Leidt uit de trappen, de paden en de winkels af waar boven de sporen een hal ligt. De bron tekent alleen looplijnen, dus de
 * omtrek is een schatting. Geeft null als er alleen een brug, een tunnel of een hal op straathoogte is.
 */
export function zoekHal(kaart: Stationskaart, winkels: readonly Punt[]): Halplan | null {
  const rij = rijenTrappen(kaart).toSorted((a, b) => b.punten.length - a.punten.length)[0];
  if (!rij) return null;
  const { stelsel, vloeren, perrons } = kaart;
  const [van, tot] = uiterste(rij.punten.map(([, u]) => u));
  const bij = winkels.map(stelsel.naarLokaal).filter(([, u]) => u > van - WINKEL_M && u < tot + WINKEL_M);
  if (bij.length < MIN_WINKELS) return null;
  const perronV = uiterste(perrons.flatMap(({ vloer }) => vloer.vlak.map(stelsel.naarLokaal))
    .filter(([, u]) => u > van && u < tot).map(([v]) => v));
  const padV = vloeren
    .filter(({ soort, vlak, hoogte }) => soort === 'gang' && vlak.some((punt) => Math.abs(hoogte(...punt) - rij.y) < VLAK_M))
    // Waar een pad begint te zakken, houdt de hal op.
    .flatMap(({ vlak, hoogte }) => vlak.filter((punt) => Math.abs(hoogte(...punt) - rij.y) < VLAK_M).map(stelsel.naarLokaal))
    .filter(([v, u]) => u > van && u < tot && v > perronV[0] - BUITEN_PERRONS_M && v < perronV[1] + BUITEN_PERRONS_M)
    .map(([v]) => v);
  if (padV.length === 0) return null;
  const us = uiterste([van, tot, ...bij.map(([, u]) => u)]);
  return { y: rij.y, v: uiterste(padV), u: [us[0] - RUIM_M, us[1] + RUIM_M] };
}

/** Een recht vlak langs de assen, als `[v0, u0, v1, u1]`. */
export type Vak = readonly [v0: number, u0: number, v1: number, u1: number];

export function vakOm(punten: readonly Punt[], ruim = 0): Vak {
  const [v, u] = [uiterste(punten.map(([p]) => p)), uiterste(punten.map(([, p]) => p))];
  return [v[0] - ruim, u[0] - ruim, v[1] + ruim, u[1] + ruim];
}

/** Verdeelt een recht vlak in rechthoeken om de openingen heen. */
export function verdeelVak([v0, u0, v1, u1]: Vak, gaten: readonly Vak[]): Vak[] {
  const binnen = gaten.filter((gat) => gat[0] < v1 && gat[2] > v0 && gat[1] < u1 && gat[3] > u0);
  const snedes = [...new Set([u0, u1, ...binnen.flatMap((gat) => [gat[1], gat[3]])])]
    .filter((u) => u >= u0 && u <= u1).toSorted((a, b) => a - b);
  return snedes.slice(1).flatMap((tot, i): Vak[] => {
    const van = snedes[i]!;
    const dicht = binnen.filter((gat) => gat[1] < tot && gat[3] > van).toSorted((a, b) => a[0] - b[0]);
    const stukken: Vak[] = [];
    let v = v0;
    for (const gat of dicht) {
      if (gat[0] > v) stukken.push([v, van, gat[0], tot]);
      v = Math.max(v, gat[2]);
    }
    if (v < v1) stukken.push([v, van, v1, tot]);
    return stukken;
  });
}

/** Voegt openingen samen die bijna tegen elkaar liggen, zoals twee trappen naast elkaar. */
export function voegGatenSamen(gaten: readonly Vak[], tussen = 1): Vak[] {
  const uit: Vak[] = [];
  for (const gat of gaten) {
    let nieuw = gat;
    for (let i = uit.length - 1; i >= 0; i--) {
      const ander = uit[i]!;
      const raakt = ander[0] < nieuw[2] + tussen && ander[2] > nieuw[0] - tussen && ander[1] < nieuw[3] && ander[3] > nieuw[1];
      if (!raakt) continue;
      nieuw = vakOm([[ander[0], ander[1]], [ander[2], ander[3]], [nieuw[0], nieuw[1]], [nieuw[2], nieuw[3]]]);
      uit.splice(i, 1);
    }
    uit.push(nieuw);
  }
  return uit;
}
