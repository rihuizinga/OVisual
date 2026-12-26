import type { Gevelstand } from '../../pand/materiaal';
import { maakNagebouwd } from '../nagebouwd';
import { bouwHuisVanDelft } from './bouw';
import { HOEK } from './maten';
import { maakMaterialen } from './materialen';

/** Het Huis van Delft bij het station. */
export const maakHuisVanDelft = (stand: Gevelstand) => maakNagebouwd(HOEK, () => {
  const materialen = maakMaterialen(stand);
  return { vorm: bouwHuisVanDelft(materialen), opruimen: () => materialen.opruimen() };
});
