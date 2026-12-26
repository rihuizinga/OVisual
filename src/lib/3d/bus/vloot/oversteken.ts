import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Plaats, Vloer } from '../../wereld/typen';
import { puntNaarWereld } from '../binnen/ligging';
import { HALF, LANG } from '../model/maten';
import { standOp, type Busweg } from '../weg/busweg';

/** Zoveel meter voor de bus gaat de oversteek al dicht: genoeg om op je gemak de overkant te halen. */
const VOORUIT_M = 14;
const STAP_M = 0.5;

/** Tussen deze afstanden rijdt de bus over een oversteek. */
export interface Kruising {
  oversteek: string;
  van: number;
  tot: number;
}

const RAND: readonly Punt[] = [0, 0.2, 0.4, 0.6, 0.8, 1].flatMap((deel): Punt[] => [-HALF, 0, HALF].map((x) => [x, deel * LANG]));

/** Alle oversteken waar een bus op deze weg overheen komt. */
export function zoekKruisingen(weg: Busweg, oversteken: readonly Vloer[]): Kruising[] {
  const raak = new Map<string, Kruising>();
  const kader = oversteken.flatMap(({ vlak }) => vlak);
  const [mx, mz] = [0, 1].map((as) => kader.reduce((som, punt) => som + punt[as]!, 0) / kader.length) as [number, number];
  for (let langs = LANG; langs < weg.lengte; langs += STAP_M) {
    const stand = standOp(weg, langs);
    if (Math.hypot(stand.x - mx, stand.z - mz) > 60) continue;
    const punten = RAND.map((punt) => puntNaarWereld(stand, punt));
    for (const { id, vlak } of oversteken) {
      if (!punten.some((punt) => ligtIn(punt, vlak))) continue;
      const oud = raak.get(id);
      raak.set(id, { oversteek: id, van: oud?.van ?? langs - STAP_M, tot: langs + STAP_M });
    }
  }
  return [...raak.values()];
}

export interface Rijder {
  langs: number;
  kruisingen: readonly Kruising[];
  /** Rijdt hij, of staat hij op het punt om weg te rijden? */
  rijdt: boolean;
}

/**
 * Welke oversteken nu dicht zijn. Staat er nog iemand op, dan blijft hij open: de bus wacht, en niemand komt vast te staan.
 */
export function dichteOversteken(oversteken: readonly Vloer[], bussen: readonly Rijder[], mensen: readonly Plaats[]): Set<string> {
  const dicht = new Set<string>();
  for (const { langs, kruisingen, rijdt } of bussen) {
    if (!rijdt) continue;
    for (const { oversteek, van, tot } of kruisingen) if (langs > van - VOORUIT_M && langs < tot) dicht.add(oversteek);
  }
  for (const { id, vlak } of oversteken) {
    if (dicht.has(id) && mensen.some(({ x, z }) => ligtIn([x, z], vlak))) dicht.delete(id);
  }
  return dicht;
}
