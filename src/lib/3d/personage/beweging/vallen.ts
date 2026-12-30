import type { Val } from '../../wereld/typen';
import { ligtDeel } from '../../wereld/val';
import { HEUP } from '../vorm/skelet';
import { naar, POSE, VOET, zetArm, type Pose } from './pose';

/** Zo hoog ligt het midden van het lijf boven de grond. */
const LIGT_M = 0.13;

/** Achterover op de grond, met de armen wijd. Bij het opstaan trekt iemand eerst de knieën op. */
export function zetVal(p: Pose, { sinds }: Val) {
  const w = ligtDeel(sinds);
  if (w <= 0) return;
  naar(p, POSE.kantel, Math.PI / 2 - 0.08, w);
  naar(p, POSE.til, LIGT_M - HEUP[1], w);
  naar(p, POSE.hoofdKnik, 0.35, w);
  zetArm(p, POSE.armL, w, 0.3, 1.0, 0.1, 0.5, 0, 0, 0.2);
  zetArm(p, POSE.armR, w, 0.55, 0.8, 0.2, 0.9, 0, 0, 0.2);
  const op = 4 * w * (1 - w);
  for (const [voet, hoog] of [[POSE.voetL, 0.12], [POSE.voetR, 0.24]] as const) {
    p[voet + VOET.y]! += hoog * w + 0.18 * op;
    p[voet + VOET.z]! -= hoog * w + 0.12 * op;
  }
}
