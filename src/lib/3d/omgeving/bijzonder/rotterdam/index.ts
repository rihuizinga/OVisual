import type { Gevelstand } from '../../pand/materiaal';
import { maakStationsgebouw } from '../stationsgebouw';
import type { Stap } from '../markt/vorm/stap';
import { bouwDaken, bouwDakramen, bouwGevels, bouwRanden } from './hal';
import { bouwGolven, bouwKaprand } from './kap';
import { ROTTERDAM } from './maten';

export const STAPPEN: readonly Stap[] = [bouwDaken, bouwRanden, bouwGevels, bouwDakramen, bouwGolven, bouwKaprand];

/** Station Rotterdam Centraal van buiten; het bestaat alleen als je in de buurt bent. */
export const maakRotterdam = (stand: Gevelstand) =>
  maakStationsgebouw({ ...ROTTERDAM, STAPPEN, KLEIN: { x: 60, z: 110, m: 90 } }, stand);
