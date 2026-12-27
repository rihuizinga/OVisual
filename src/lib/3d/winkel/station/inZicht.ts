import type { Plaats } from '../../wereld/typen';
import { maakPlaatser } from '../plaatsWinkel';
import { isBinnen, type Pand } from './wanden';

/** Zo ver mag iets voor de open kant uitsteken, zoals een deur die openstaat. */
const SPELING_M = 0.5;
const NET_VOOR_M = 0.1;

/** Een winkel is rondom dicht, behalve aan de voorkant. Deze plek ligt voor die open kant, of er net naast. */
const ligtVoor = ({ plek }: Pand, wie: Plaats, vanaf = -SPELING_M) => maakPlaatser(plek).naarBinnen(wie).z > vanaf;

/**
 * Welke winkels het oog kan zien. Achter de voorkant van een winkel zie je alleen de buitenkant van zijn wanden, en die hoort bij het
 * station. Ben je zelf in een winkel, dan zie je door de open kant alleen wat daar voor ligt.
 */
export function winkelsInZicht<P extends { pand: Pand }>(winkels: readonly P[], oog: Plaats): Set<P> {
  const hier = winkels.find(({ pand }) => isBinnen(pand, oog));
  return new Set(winkels.filter((winkel) => {
    const { plek, breed, hoog } = winkel.pand;
    if (winkel === hier) return true;
    // Van bovenaf kijk je over de wanden heen.
    if (oog.y - plek.y > hoog) return true;
    if (!ligtVoor(winkel.pand, oog)) return false;
    const op = maakPlaatser(plek);
    // Verder naar binnen zie je de buren niet meer: hun voorkant ligt in dezelfde lijn als die van jou.
    return !hier || ligtVoor(hier.pand, oog)
      || [-0.5, 0, 0.5].some((deel) => ligtVoor(hier.pand, op.plaats({ x: deel * breed, y: 0, z: 0 }), NET_VOOR_M));
  }));
}

/** Iemand die net naar buiten loopt, zie je ook als zijn winkel zelf uit het zicht is. */
export const staatBuiten = (pand: Pand, wie: Plaats) => ligtVoor(pand, wie);
