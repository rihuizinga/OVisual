import type { Gevelstand } from '../../pand/materiaal';
import { maakNagebouwd } from '../nagebouwd';
import { bouwOudStation } from './bouw';
import { maakMateriaal } from './materiaal';
import { HOEK } from './maten';

/** Het oude station van Delft uit 1885, naast het nieuwe. */
export const maakOudStation = (stand: Gevelstand) => maakNagebouwd(HOEK, () => {
  const materiaal = maakMateriaal(stand);
  return { vorm: bouwOudStation(materiaal), opruimen: () => materiaal.dispose() };
});
