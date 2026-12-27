import { maakPlaatser } from '../plaatsWinkel';
import type { Stationswinkel } from '../../station/typen';
import type { Hindernis, Plaats } from '../../wereld/typen';

/** Achter de wanden is niets gebouwd. Zo dik telt dat mee, zodat de camera er in een hoek niet doorheen kijkt. */
const DIK_M = 5;
/** De camera let alleen op wat vlakbij begint, dus een lange wand bestaat uit stukken. */
const STUK_M = 3;

type Pand = Stationswinkel['pand'];
type Blok = readonly [x0: number, x1: number, z0: number, z1: number];

const inStukken = (van: number, tot: number): [number, number][] => {
  const aantal = Math.ceil((tot - van) / STUK_M);
  return Array.from({ length: aantal }, (_, i) => [van + ((tot - van) * i) / aantal, van + ((tot - van) * (i + 1)) / aantal]);
};

export function isBinnen({ plek, breed, diep, hoog }: Pand, wie: Plaats): boolean {
  const { x, y, z } = maakPlaatser(plek).naarBinnen(wie);
  return Math.abs(x) < breed / 2 && z < 0 && z > -diep && y > -0.5 && y < hoog;
}

/** Alles achter de zijwanden en de achterwand van een winkel, alleen voor de camera. */
export function achterDeWanden({ plek, breed, diep, hoog }: Pand): Hindernis[] {
  const half = breed / 2;
  const blokken: Blok[] = [
    ...inStukken(-half, half).map(([x0, x1]): Blok => [x0, x1, -diep - DIK_M, -diep]),
    ...inStukken(-diep - DIK_M, 0).flatMap(([z0, z1]): Blok[] => [[-half - DIK_M, -half, z0, z1], [half, half + DIK_M, z0, z1]]),
  ];
  const op = maakPlaatser(plek);
  return blokken.map(([x0, x1, z0, z1]) =>
    op.hindernis({ vlak: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], van: 0, tot: hoog + DIK_M }));
}
