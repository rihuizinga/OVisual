import type { Gevelstand } from '../../pand/materiaal';
import type { Stap } from '../markt/vorm/stap';
import { HOLLANDS_SPOOR } from './maten';
import { bouwLuifel } from './luifel';
import { maakStationsgebouw } from '../stationsgebouw';
import { bouwMiddenmuur, bouwMiddenrest, bouwOrde } from './midden';
import { bouwTop } from './top';
import { bouwTorens } from './toren';
import { bouwOverkapping, bouwPaviljoen, bouwVleugel } from './vleugels';

export const STAPPEN: readonly Stap[] = [
  bouwMiddenmuur, bouwOrde, bouwTorens, bouwTop, bouwMiddenrest, bouwLuifel, bouwPaviljoen, bouwVleugel, bouwOverkapping,
];

/** Het stationsgebouw van Den Haag HS; het bestaat alleen als je in de buurt bent. */
export const maakHollandsSpoor = (stand: Gevelstand) =>
  maakStationsgebouw({ ...HOLLANDS_SPOOR, STAPPEN, KLEIN: { x: 0, z: 0, m: 50 } }, stand);
