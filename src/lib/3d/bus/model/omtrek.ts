import type { Punt } from '../../spoor/spoorpad';
import { HALF, LANG } from './maten';

/** De voorkant loopt iets bol en gaat met een ruime bocht over in de zijkant. Van links naar rechts, als (x, z). */
const RECHTS_VOOR: readonly Punt[] = [[0.35, 0.008], [0.7, 0.035], [0.95, 0.085], [1.1, 0.15], [1.2, 0.25], [1.255, 0.37], [HALF, 0.5]];
const RECHTS_ACHTER: readonly Punt[] = [[0.6, 0], [1.05, 0.015], [1.18, 0.05], [1.25, 0.12], [HALF, 0.24]];

const spiegel = (punten: readonly Punt[]): Punt[] => punten.map(([x, z]): Punt => [-x, z]).reverse();

export const NEUS: readonly Punt[] = [...spiegel(RECHTS_VOOR), [0, 0], ...RECHTS_VOOR];
export const STAART: readonly Punt[] = [...spiegel(RECHTS_ACHTER), ...RECHTS_ACHTER].map(([x, z]): Punt => [x, LANG - z]);
/** Hier begint en eindigt de rechte zijwand. */
export const ZIJWAND = { van: 0.5, tot: LANG - 0.24 } as const;

/** Helemaal rond, met het eerste punt aan het eind nog eens. */
export const ROND: readonly Punt[] = [...NEUS, ...[...STAART].reverse(), NEUS[0]!];

/** De voorruit helt een beetje achterover. */
export const helling = (y: number) => Math.max(0, y - 0.95) * 0.075;
