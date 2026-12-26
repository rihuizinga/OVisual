import type { Coordinaat } from '@/services/ov/types';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../../spoor/wereld';
import type { Gronddeel } from '../../straat/typen';
import { HOEK } from '../huisvandelft/maten';

/** Het plein tussen het Huis van Delft en het fietspad langs de gracht, in meters vanaf de zuidoosthoek van het gebouw. */
const PLEIN: readonly Punt[] = [[-27, -104], [-20, -104], [24, -20], [44, 8], [30, 12], [6, 8], [-1, -7]];

export interface Plein {
  /** Bestrating van grote velden in verschillende kleuren. */
  lappen: Punt[][][];
  /** Plantvakken, met het lage muurtje eromheen apart. */
  bedden: Punt[][][];
  muren: Punt[][][];
  /** De stalen plaat die in een plantvak ligt. */
  platen: Punt[][][];
}

/** Zuidoosthoek van het Huis van Delft, in meters rond het midden van de kaart. */
export const naarHoek = (kaartmidden: Coordinaat): Punt => maakProjectie(kaartmidden)([HOEK.lat, HOEK.lng]) as Punt;

const midden = (ring: readonly Punt[]): Punt => {
  const [x, z] = ring.reduce(([a, b], [c, d]) => [a + c, b + d] as const, [0, 0] as Punt);
  return [x / ring.length, z / ring.length];
};

/** Is dit het plein? Alleen dan vallen deze plekken binnen de omtrek; ergens anders op de kaart vindt hij niets. */
export function maakPleinzoeker(kaartmidden: Coordinaat): (plek: Punt) => boolean {
  const [hx, hz] = naarHoek(kaartmidden);
  const omtrek = PLEIN.map(([x, z]): Punt => [x + hx, z + hz]);
  return (plek) => ligtIn(plek, omtrek);
}

/** Zoekt het plein op in de straten van de kaart. De vormen zijn dus gemeten; alleen wat erop ligt vullen we in. */
export function kiesPlein(delen: readonly Gronddeel[], kaartmidden: Coordinaat): Plein | null {
  const opPlein = maakPleinzoeker(kaartmidden);
  const hier = delen.filter(({ ringen, peil }) => ringen[0] && peil === 'hoog' && opPlein(midden(ringen[0])));
  const van = (soort: Gronddeel['soort'], vanafM2 = 0) =>
    hier.filter((deel) => deel.soort === soort && Math.abs(oppervlak(deel.ringen[0]!)) > vanafM2).map(({ ringen }) => ringen);
  const plein = { lappen: van('natuursteen'), bedden: van('beplanting', 10), muren: van('stoeprand', 10), platen: van('stoeptegel', 10) };
  return plein.lappen.length && plein.bedden.length ? plein : null;
}
