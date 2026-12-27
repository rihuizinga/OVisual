import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Plaats } from '../../wereld/typen';
import { puntNaarWereld } from '../binnen/ligging';
import type { Voertuigsoort } from '../soort/typen';
import type { Busweg } from '../weg/busweg';

/** Zoveel meter voor de bus gaat de oversteek al dicht: genoeg om op je gemak de overkant te halen. */
const VOORUIT_M = 14;
const STAP_M = 0.5;

/** Een stuk weg waar mensen oversteken. */
export interface Zone {
  id: string;
  vlak: readonly Punt[];
}

/** Tussen deze afstanden rijdt de bus over een oversteek. */
export interface Kruising {
  oversteek: string;
  van: number;
  tot: number;
}

/** Punten op de vloer van het voertuig, om de twee meter. */
function randVan({ half, lang }: Voertuigsoort): Punt[] {
  const aantal = Math.ceil(lang / 2);
  return Array.from({ length: aantal + 1 }, (_, i) => (i / aantal) * lang).flatMap((z): Punt[] => [-half, 0, half].map((x) => [x, z]));
}

export function middenVan({ vlak }: Zone): Punt {
  const [x, z] = vlak.reduce(([sx, sz], [px, pz]): Punt => [sx + px, sz + pz], [0, 0]);
  return [x / vlak.length, z / vlak.length];
}

/** Alle oversteken waar een bus op deze weg overheen komt. */
export function zoekKruisingen(weg: Busweg, oversteken: readonly Zone[], soort: Voertuigsoort): Kruising[] {
  const raak = new Map<string, Kruising>();
  const [rand, zones] = [randVan(soort), oversteken.map((zone) => ({ ...zone, midden: middenVan(zone) }))];
  for (let langs = soort.begin; langs < weg.lengte; langs += STAP_M) {
    const { x, z } = weg.plekOp(langs);
    const dichtbij = zones.filter(({ midden }) => Math.hypot(midden[0] - x, midden[1] - z) < soort.lang + 15);
    if (dichtbij.length === 0) continue;
    const stand = soort.standOp(weg, langs);
    const punten = rand.map((punt) => puntNaarWereld(stand, punt));
    for (const { id, vlak } of dichtbij) {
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
export function dichteOversteken(oversteken: readonly Zone[], bussen: readonly Rijder[], mensen: readonly Plaats[]): Set<string> {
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
