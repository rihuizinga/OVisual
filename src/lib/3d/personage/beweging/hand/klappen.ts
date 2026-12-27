import type { Beweging } from '../gebaren';
import { ARM, naar, POSE, zetArm, type Pose } from '../pose';
import type { Drager } from './drager';
import { grijp } from './grijpen';

/** Zo ver staat elke palm van het midden als de handen elkaar raken, en zoveel verder als ze open zijn. */
const [RAAKT_M, OPEN_M] = [0.012, 0.13];
/** Hoogte en afstand van de handen, staand en zittend. */
const [STAAND, ZITTEND] = [{ y: 1.25, z: -0.29 }, { y: 0.92, z: -0.29 }];
/** Zonder opgave liggen de handen stil tegen elkaar. */
const DICHT = 0;

/** Armen voor de borst, en het hoofd iets omhoog. Waar de handen elkaar raken, regelt `legKlaphanden`. */
export const klappen: Beweging = (p, w, tijd, eigen) => {
  for (const arm of [POSE.armL, POSE.armR]) zetArm(p, arm, w, 0.3, 0.1, 0.5, 1.75, 0, 0.1, 0.08);
  p[POSE.rugBuig]! += w * 0.02;
  p[POSE.hoofdKnik]! += w * (0.05 + 0.03 * Math.sin(tijd * 2.1 + eigen * 6.283));
  p[POSE.hoofdRol]! += w * (eigen - 0.5) * 0.12;
};

/** Brengt de palmen naar elkaar toe. De een klapt recht voor zich, de ander wat schuin met één hand boven. */
export function legKlaphanden(p: Pose, w: number, open: number | undefined, zit: number, eigen: number, { bol = 0 }: Drager) {
  if (w <= 0.001) return;
  const wijd = RAAKT_M + OPEN_M * (open ?? DICHT);
  const [y, z] = [STAAND.y + (ZITTEND.y - STAAND.y) * zit + (eigen - 0.5) * 0.08, STAAND.z - bol];
  const schuin = (eigen - 0.5) * 0.5 * (open ?? DICHT) * OPEN_M;
  for (const arm of [POSE.armL, POSE.armR]) naar(p, arm + ARM.vingers, 0.08, w);
  grijp(p, false, wijd, y + schuin, z, w, false);
  grijp(p, true, -wijd, y - schuin, z, w, false);
}
