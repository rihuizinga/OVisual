import type { Aard } from '../aard';
import { ARM, POSE, type Pose } from '../pose';

const TAU = Math.PI * 2;

/**
 * Armen bij het lopen (`ren` 0) en rennen (`ren` 1, en `hard` bij een sprint). Bij het lopen hangt de arm los: hij zwaait
 * meer naar achteren dan naar voren, de onderarm komt er iets later achteraan, en de vingers zijn half dicht.
 */
export function zwaaiArmen(p: Pose, fase: number, snelheid: number, ren: number, hard: number, aard: Aard) {
  const loopt = 1 - ren;
  const uit = (0.08 + 0.13 * Math.min(1.6, snelheid)) * aard.zwaai * loopt + (0.72 + 0.3 * hard) * ren;
  for (const [arm, kant] of [
    [POSE.armL, -1],
    [POSE.armR, 1],
  ] as const) {
    const zwaai = kant * Math.cos(TAU * (fase - 0.04));
    const na = kant * Math.cos(TAU * (fase - 0.1));
    p[arm + ARM.heffen] = zwaai * uit - 0.08;
    p[arm + ARM.zij] = -0.12 + (0.1 + 0.16 * hard) * ren;
    p[arm + ARM.draai] = 0.12 + 0.3 * ren;
    p[arm + ARM.elleboog] = (0.24 + 0.6 * aard.elleboog + 0.35 * na * uit) * loopt + (1.5 + 0.25 * zwaai) * ren;
    p[arm + ARM.onderarm] = 0.1;
    p[arm + ARM.pols] = 0.05;
    p[arm + ARM.polsZij] = 0;
    p[arm + ARM.vingers] = 0.95 + 0.25 * ren;
  }
}
