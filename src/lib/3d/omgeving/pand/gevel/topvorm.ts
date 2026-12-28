import type { Topsoort } from '../typen';

export type Punt2 = readonly [x: number, y: number];
export interface Topmaat {
  half: number;
  goot: number;
  top: number;
}

const HALS_M = 0.8;
const bocht = (delen: number, punt: (deel: number) => Punt2) => Array.from({ length: delen + 1 }, (_, i) => punt(i / delen));

const VORMEN: Record<Exclude<Topsoort, 'lijst'>, (maat: Topmaat, hals: number) => Punt2[]> = {
  trap({ half, goot, top }, hals) {
    const treden = Math.max(3, Math.min(7, Math.round((top - goot) / 0.6)));
    const hoog = (top - goot) / treden;
    return Array.from({ length: treden }, (_, i): Punt2[] => {
      const x = half + ((hals - half) * i) / (treden - 1);
      return [[x, goot + hoog * i], [x, goot + hoog * (i + 1)]];
    }).flat();
  },
  // Eerst een holle bocht naar binnen, dan de rechte schouders van de klok.
  klok: ({ half, goot, top }, hals) => [
    [half, goot],
    ...bocht(5, (deel) => {
      const hoek = (deel * Math.PI) / 2;
      return [half - (half - hals) * Math.sin(hoek), goot + 0.3 + (top - goot - 0.95) * (1 - Math.cos(hoek))];
    }),
    [hals, top - 0.4], [hals * 0.62, top - 0.12], [0, top],
  ],
  hals: ({ half, goot, top }, hals) => {
    const breed = Math.max(hals, half * 0.48);
    return [[half, goot], [half, goot + 0.12], [breed, goot + 0.12], [breed, top - 0.55], [0, top]];
  },
  punt: ({ half, goot, top }) => [[half, goot], [half, goot + 0.15], [0.12, top]],
  tuit: ({ half, goot, top }, hals) => [[half, goot], [half, goot + 0.3], [hals * 0.6, top - 0.5], [hals * 0.6, top]],
};

/** Rechterhelft van de omtrek van een topgevel, van de goot naar de top. De linkerhelft is het spiegelbeeld. */
export function topvorm(soort: Exclude<Topsoort, 'lijst'>, maat: Topmaat): Punt2[] {
  return VORMEN[soort](maat, Math.min(maat.half * 0.4, HALS_M));
}
