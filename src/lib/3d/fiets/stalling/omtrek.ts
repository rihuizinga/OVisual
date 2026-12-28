import type { Punt } from '../../spoor/spoorpad';
import type { Hindernis } from '../../wereld/typen';

/** Waar een lijn met vaste z binnen de omtrek ligt, als stukken van x. */
export function snij(omtrek: readonly Punt[], z: number): [number, number][] {
  const kruisingen = omtrek.flatMap((a, i) => {
    const b = omtrek[(i + 1) % omtrek.length]!;
    return a[1] > z === b[1] > z ? [] : [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])];
  }).sort((p, q) => p - q);
  return Array.from({ length: Math.floor(kruisingen.length / 2) }, (_, i) => [kruisingen[i * 2]!, kruisingen[i * 2 + 1]!]);
}

export interface Zijde {
  van: Punt;
  tot: Punt;
}

/** De zijden van een zaal waar een wand staat; `open` telt af van 0, de zijde na het eerste punt. */
export const wandzijden = (omtrek: readonly Punt[], open: readonly number[]): Zijde[] => omtrek
  .map((van, i) => ({ van, tot: omtrek[(i + 1) % omtrek.length]!, i }))
  .filter(({ i }) => !open.includes(i))
  .map(({ van, tot }) => ({ van, tot }));

/** Draait de omtrek zo dat links van elke zijde altijd binnen ligt. */
export function linksom(omtrek: readonly Punt[]): Punt[] {
  const dubbel = omtrek.reduce((som, [x, z], i) => {
    const [x2, z2] = omtrek[(i + 1) % omtrek.length]!;
    return som + x * z2 - x2 * z;
  }, 0);
  return dubbel > 0 ? [...omtrek] : [...omtrek].reverse();
}

/** Wand van `dik` meter aan de binnenkant van een zijde. */
export function wandvlak({ van, tot }: Zijde, dik: number, hoog: number): Hindernis {
  const lengte = Math.hypot(tot[0] - van[0], tot[1] - van[1]);
  const [nx, nz] = [(-(tot[1] - van[1]) / lengte) * dik, ((tot[0] - van[0]) / lengte) * dik];
  return { vlak: [van, tot, [tot[0] + nx, tot[1] + nz], [van[0] + nx, van[1] + nz]], van: 0, tot: hoog };
}
