import type { Gevelstand } from '../../pand/materiaal';
import { maakStationsgebouw } from '../stationsgebouw';
import type { Stap } from '../markt/vorm/stap';
import { bouwDaken, bouwDakramen, bouwGoten, bouwZijkanten } from './hal';
import { bouwGolven, bouwKaprand, bouwKapwanden } from './kap';
import { ROTTERDAM } from './maten';
import { bouwMetro } from './metro';
import { bouwGlasdak, bouwHaltekappen } from './plein';
import { bouwLinkervoet, bouwPlafond, bouwPunt, bouwSteileWand } from './punt';
import { bouwNamen, bouwVoorgevel } from './voorgevel';

export const STAPPEN: readonly Stap[] = [
  bouwPunt, bouwSteileWand, bouwLinkervoet, bouwPlafond, bouwDaken, bouwZijkanten, bouwVoorgevel, bouwNamen, bouwDakramen, bouwGoten,
  bouwGolven, bouwKaprand, bouwKapwanden, bouwGlasdak, bouwHaltekappen, bouwMetro,
];

/** Station Rotterdam Centraal van buiten; het bestaat alleen als je in de buurt bent. */
export const maakRotterdam = (stand: Gevelstand) =>
  maakStationsgebouw({ ...ROTTERDAM, STAPPEN, KLEIN: { x: 60, z: 110, m: 160 } }, stand);
