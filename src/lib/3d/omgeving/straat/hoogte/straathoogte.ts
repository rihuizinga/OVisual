import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../../spoor/wereld';
import delft from './delft.json' with { type: 'json' };

/** Hoogte van de stoep op een plek, in meters; nul is het plein voor de ingang van station Delft. */
export type Straathoogte = (x: number, z: number) => number;

/** Waar en hoe sterk de hoogte geldt, zo klein dat het naar de achtergrond kan. */
export interface Hoogteligging {
  midden: Coordinaat;
  /** Zie `STRAATHOOGTE_DEEL`. */
  deel?: number;
}

/** De grond bestaat uit platte driehoeken tussen de punten van het raster. */
export interface Raster {
  x: number;
  z: number;
  stap: number;
  /** Aantal vakken naar het oosten en naar het zuiden; daarbuiten is alles vlak. */
  breed: number;
  diep: number;
}

/**
 * Hoeveel van het gemeten verschil we gebruiken: 0 is overal vlak, 1 is echt. Dit gaat pas naar 1 als grond, looproutes, trams,
 * bruggen en het station allemaal met `maakStraathoogte` rekenen; tot die tijd zou de helft zweven.
 */
export const STRAATHOOGTE_DEEL = 0;

/** Hoogte in het raster, in centimeters; daarbuiten is alles vlak. */
const punt = (rij: number, kolom: number) => delft.cm[rij]?.[kolom] ?? 0;

/** Het raster in meters rond `midden`. Wie grond tekent moet precies langs deze lijnen knippen, anders ontstaan er kieren. */
export function rasterRond(midden: Coordinaat): Raster {
  const [x, z] = maakProjectie(midden)([delft.lat, delft.lng]);
  return { x: x + delft.x, z: z + delft.z, stap: delft.stap, breed: delft.cm[0]!.length - 1, diep: delft.cm.length - 1 };
}

/**
 * Ten westen van station Delft ligt de straat ongeveer twee meter lager (AHN, zie `scripts/omgeving/straathoogte.py`). Geeft de
 * hoogte in meters rond `midden`. Alles wat op straat staat telt deze hoogte bij zijn eigen hoogte op.
 */
export function maakStraathoogte(midden: Coordinaat, deel: number = STRAATHOOGTE_DEEL): Straathoogte {
  const raster = rasterRond(midden);
  return (x, z) => {
    if (deel === 0) return 0;
    const [k, r] = [(x - raster.x) / raster.stap, (z - raster.z) / raster.stap];
    const [kolom, rij] = [Math.floor(k), Math.floor(r)];
    const [a, b] = [k - kolom, r - rij];
    const [rechts, onder] = [punt(rij, kolom + 1), punt(rij + 1, kolom)];
    const cm = a + b <= 1
      ? punt(rij, kolom) * (1 - a - b) + rechts * a + onder * b
      : punt(rij + 1, kolom + 1) * (a + b - 1) + onder * (1 - a) + rechts * (1 - b);
    return (cm / 100) * deel;
  };
}
