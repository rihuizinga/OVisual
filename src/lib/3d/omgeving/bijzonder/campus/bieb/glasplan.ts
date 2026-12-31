import type { Punt } from '../../../../spoor/spoorpad';
import { westwand } from './plan';

/** De westwand sluit de bar af. Eén doorgang aan de kant van de hoofdingang. */
const [noord, zuid, oost] = [-0.5, 11.45, -13.1];
export const DOORGANG = [[-18.5, noord], [-15.7, noord]] as const;
export const RUITEN: readonly (readonly [Punt, Punt])[] = [
  [westwand(noord), DOORGANG[0]], [DOORGANG[1], [oost, noord]],
  [[oost, noord], [oost, zuid]], [[oost, zuid], westwand(zuid)],
];
