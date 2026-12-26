import type { Gereedschap } from '../../uiterlijk';
import { naar, POSE, zetArm, type Pose } from '../pose';
import type { Draagwijze } from './vasthouden';

/** Rechts, behalve als die hand al gereedschap vasthoudt. Koffer en stok zitten altijd links. */
export const draagtLinks = ({ gereedschap = 'geen' }: { gereedschap?: Gereedschap }) => gereedschap !== 'geen' && gereedschap !== 'doek';

/** Iets kleins houd je voor je, een tas hangt langs je been. */
export function zetDraagarm(p: Pose, wijze: Draagwijze, links: boolean, w: number) {
  if (w <= 0) return;
  const arm = links ? POSE.armL : POSE.armR;
  if (wijze === 'vast') {
    zetArm(p, arm, w, 0.2, -0.05, 0.34, 1.32, 0, 0.05, 0.6);
    return;
  }
  if (wijze === 'schaal') {
    zetArm(p, arm, w, 0.16, -0.05, 0.3, 1.45, -1.5, 0.05, 0.2);
    return;
  }
  p[arm]! *= 1 - 0.55 * w;
  naar(p, arm + 1, -0.02, w);
  naar(p, arm + 3, 0.12, w);
}
