import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../../spoor/wereld';
import delft from './delft.json' with { type: 'json' };

/** Hoogte van de stoep op een plek, in meters; nul is het plein voor de ingang van station Delft. */
export type Straathoogte = (x: number, z: number) => number;

/**
 * Hoeveel van het gemeten verschil we gebruiken: 0 is overal vlak, 1 is echt. Dit gaat pas naar 1 als grond, looproutes, trams,
 * bruggen en het station allemaal met `maakStraathoogte` rekenen; tot die tijd zou de helft zweven.
 */
export const STRAATHOOGTE_DEEL = 0;

/** Hoogte in het raster, in centimeters; daarbuiten is alles vlak. */
const punt = (rij: number, kolom: number) => delft.cm[rij]?.[kolom] ?? 0;

/**
 * Ten westen van station Delft ligt de straat ongeveer twee meter lager (AHN, zie `scripts/omgeving/straathoogte.py`). Geeft de
 * hoogte in meters rond `midden`. Alles wat op straat staat telt deze hoogte bij zijn eigen hoogte op.
 */
export function maakStraathoogte(midden: Coordinaat, deel: number = STRAATHOOGTE_DEEL): Straathoogte {
  const [stationX, stationZ] = maakProjectie(midden)([delft.lat, delft.lng]);
  return (x, z) => {
    if (deel === 0) return 0;
    const [k, r] = [(x - stationX - delft.x) / delft.stap, (z - stationZ - delft.z) / delft.stap];
    const [kolom, rij] = [Math.floor(k), Math.floor(r)];
    const [a, b] = [k - kolom, r - rij];
    const boven = punt(rij, kolom) * (1 - a) + punt(rij, kolom + 1) * a;
    const onder = punt(rij + 1, kolom) * (1 - a) + punt(rij + 1, kolom + 1) * a;
    return ((boven * (1 - b) + onder * b) / 100) * deel;
  };
}
