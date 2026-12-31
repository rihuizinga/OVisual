import type { Punt } from '../../../../spoor/spoorpad';
import { HAL, westwand } from './plan';

/** De voordeur van Coffee Star loopt evenwijdig aan de buitendeuren, aan de kant van de hal. */
const [, , , , , , hoek, zuid, noord] = HAL;
const helling = (zuid[0] - noord[0]) / (zuid[1] - noord[1]);
const pui = (v: number): Punt => [-14.85 + (v - hoek[1]) * helling, v];
export const DOORGANG = [pui(0.35), pui(3.05)] as const;
export const RUITEN: readonly (readonly [Punt, Punt])[] = [
  [hoek, pui(hoek[1])], [pui(hoek[1]), DOORGANG[0]],
  [DOORGANG[1], pui(11.45)], [pui(11.45), westwand(11.45)],
];
