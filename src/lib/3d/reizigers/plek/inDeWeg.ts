import { staatVoorHetBeeld } from '../../winkel/station/voorHetBeeld';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';

/** Zo lang blijft iemand nog weg nadat die opzij is: anders knippert iemand die precies op de rand loopt. */
const NOG_WEG_SEC = 0.3;

/** Wie tussen de camera en de speler staat, tekenen we even niet: anders kijk je tegen een rug aan. */
export function maakInDeWeg() {
  const weg = new Map<number, number>();
  return ({ wie, houding }: Reiziger, sec: number, oog: Plaats, speler: Plaats): boolean => {
    const nog = staatVoorHetBeeld(oog, speler, houding) ? NOG_WEG_SEC : (weg.get(wie) ?? 0) - sec;
    if (nog > 0) weg.set(wie, nog);
    else weg.delete(wie);
    return nog > 0;
  };
}
