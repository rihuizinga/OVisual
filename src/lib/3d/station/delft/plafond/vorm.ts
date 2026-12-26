import type { Punt } from '../../../spoor/spoorpad';

/** Kolommen in de hal, buiten de looproutes van de poortjes, liften en deuren. */
export const KOLOMMEN: Punt[] = [
  [-14.3, -20], [14.3, -20], [-14.3, -8.4], [14.3, -8.4], [-14.3, 9.4], [14.3, 9.4], [5.2, -35], [-14.3, -35],
];

/**
 * Rond dakraam in de patio boven de hal. Plek, maat en hoogte zijn gemeten in de 3D Basisvoorziening van het Kadaster: een verhoogde
 * ronding van 23 vierkante meter. De brede witte rand binnen komt van een foto van de eigenaar.
 */
export const DAKRAAM = { v: -6.5, u: -11, r: 2.7, top: 11.03, rand: 3.6 } as const;

/** Onderkant van het gewelf: hoog in het midden, laag waar een kolom het plafond raakt. */
export function gewelfhoogte(v: number, u: number): number {
  let dal = 0;
  for (const [kv, ku] of KOLOMMEN) dal = Math.max(dal, Math.exp(-((v - kv) ** 2 + (u - ku) ** 2) / 26));
  const golf = 0.45 * Math.sin(v / 6.5) * Math.cos(u / 8);
  return 8 - 2.75 * dal + golf * (1 - dal);
}

/** Om een zuil heen en langs de randen van de hal is het gewelf glad en wit; hoe groot dat vlak is, is een schatting. */
const [ZUIL_VRIJ_M, MIDDEN, HALF] = [2.9, [-2, -15], [22.5, 27]] as const;

/** Hoeveel meter een plek ongeveer binnen het vlak met latten ligt; onder nul is het plafond er glad. */
export function binnenLatten(v: number, u: number): number {
  const ver = (Math.abs((v - MIDDEN[0]) / HALF[0]) ** 4 + Math.abs((u - MIDDEN[1]) / HALF[1]) ** 4) ** 0.25;
  return Math.min((1 - ver) * HALF[0], ...KOLOMMEN.map(([kv, ku]) => Math.hypot(v - kv, u - ku) - ZUIL_VRIJ_M));
}
/** Hetzelfde voor het dakraam: boven nul is het de opening met zijn rand. */
export const binnenDakraam = (v: number, u: number): number => DAKRAAM.rand - Math.hypot(v - DAKRAAM.v, u - DAKRAAM.u);

/** Stukken van een lijn langs `u` waar latten hangen. */
export function latstukken(u: number, van: number, tot: number, fijn = 0.1): [number, number][] {
  const stukken: [number, number][] = [];
  let begin: number | null = null;
  for (let v = van; v <= tot + fijn; v += fijn) {
    const lat = v <= tot && binnenLatten(v, u) > 0 && binnenDakraam(v, u) < 0;
    if (lat && begin === null) begin = v;
    if (!lat && begin !== null) {
      if (v - fijn - begin > 0.4) stukken.push([begin, v - fijn]);
      begin = null;
    }
  }
  return stukken;
}

/** Cirkel als veelhoek, voor openingen in vloeren en daken. */
export const cirkel = (v: number, u: number, r: number, zijden = 40): Punt[] =>
  Array.from({ length: zijden }, (_, i) => [v + Math.cos((i / zijden) * Math.PI * 2) * r, u + Math.sin((i / zijden) * Math.PI * 2) * r]);
