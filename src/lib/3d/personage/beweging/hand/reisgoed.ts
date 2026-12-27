import { BOT } from '../../vorm/skelet';
import { reikMetHand, zetVoorwerp } from '../botten';
import { POSE, VOET, type Pose } from '../pose';
import type { Drager } from './drager';

/** Koffer of stok in de linkerhand. `w` is hoe goed de hand hem vast heeft, `thuis` hoe groot hij in beeld is. */
export function zetReisgoed(p: Pose, { koffer, stok }: Drager, loop: number, zit: number, w: number, thuis: number) {
  if (koffer) {
    const kantel = 0.6 * loop;
    const hy = 0.93 * Math.cos(kantel);
    const hz = 0.05 + 0.26 * loop;
    const opzij = -0.3 - 0.08 * zit;
    // Wie zit, laat de koffer naast zich staan; vasthouden zou de arm recht opzij trekken.
    reikMetHand(p, true, opzij, hy, hz, w * (1 - zit));
    zetVoorwerp(BOT.koffer, opzij, 0, hz + 0.93 * Math.sin(kantel), -kantel, 0, thuis);
  } else if (stok) {
    const tip = p[POSE.voetR + VOET.z]! * 0.9 - 0.13;
    const hand = tip * 0.45 - 0.1;
    reikMetHand(p, true, -0.27, 0.86, hand, w);
    zetVoorwerp(BOT.stok, -0.27, 0.86, hand, Math.atan2(tip - hand, 0.86) * -1, -0.03, thuis);
  }
}
