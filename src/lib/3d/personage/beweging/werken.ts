import { klem, meng } from '@/lib/rekenen/getal';
import type { Gereedschap } from '../uiterlijk';
import { BOT } from '../vorm/skelet';
import { zetVoorwerp } from './botten';
import { grijp } from './hand/grijpen';
import { naar, POSE, type Pose } from './pose';
import { PLAN, type Plan } from './werk';

/** Van schouder tot vingertoppen, met de elleboog nog iets gebogen. */
const ARMLENGTE = 0.57;
/** Naar iets op borsthoogte buigt niemand ver: is het buiten bereik, dan wijst de arm er alleen naar. Voor iets laags mag het wel. */
const BUIGT = { hoog: 0.2, laag: 1.55, vanaf: 0.98, tot: 0.7 };
const LENGTE: Partial<Record<Gereedschap, number>> = { dweil: 1.35, grijper: 1 };

/** Laat iemand vooroverbuigen, en bij iets laags ook door de knieën, tot de handen erbij kunnen. */
export function buigErheen(p: Pose, plan: Plan, zit: number, steelwerk: number) {
  // Met een dweil of grijper hang je iets naar voren en kijk je naar de vloer.
  p[POSE.rugBuig]! -= 0.24 * steelwerk;
  p[POSE.hoofdKnik]! -= 0.22 * steelwerk;
  const w = Math.max(plan[PLAN.handR + 3]!, plan[PLAN.handL + 3]!);
  if (w < 0.01) return;
  const h = plan[PLAN.handR + 3]! > 0.01 ? PLAN.handR : PLAN.handL;
  const x = plan[h]! - (h === PLAN.handR ? 0.158 : -0.158);
  const y = plan[h + 1]!;
  const z = plan[h + 2]!;
  const zak = 0.5 * Math.min(1, Math.max(0, (0.8 - y) / 0.7)) * (1 - zit);
  let buig = 0;
  // Het bekken schuift naar achteren om in evenwicht te blijven; dat kost weer bereik.
  const naarAchter = (hoek: number) => 0.08 * Math.sin(hoek) + zak * 0.15;
  const ver = (hoek: number) => Math.hypot(x, y - (1 - zak + 0.41 * Math.cos(hoek)), z - naarAchter(hoek) + 0.41 * Math.sin(hoek));
  const hoogstens = meng(BUIGT.hoog, BUIGT.laag, klem((BUIGT.vanaf - y) / (BUIGT.vanaf - BUIGT.tot), 0, 1));
  while (buig < hoogstens && ver(buig) > ARMLENGTE) buig += 0.05;
  naar(p, POSE.rugBuig, -buig * 0.72, w);
  p[POSE.bekkenKantel]! -= buig * 0.28 * w * (1 - zit);
  p[POSE.bekkenY]! -= zak * w;
  p[POSE.bekkenZ]! += naarAchter(buig) * w * (1 - zit);
  naar(p, POSE.hoofdKnik, Math.max(-0.55, -0.45 * Math.atan2(1.55 - y, Math.max(0.2, -z)) + buig * 0.35), w * 0.8);
  naar(p, POSE.armR + 7, plan[PLAN.vingerR]!, plan[PLAN.handR + 3]!);
  naar(p, POSE.armL + 7, plan[PLAN.vingerL]!, plan[PLAN.handL + 3]!);
}

/** Zet een steel tussen punt en top; geeft terug hoe ver je per meter opschuift. */
const steel = { x: 0, y: 0, z: 0, dx: 0, dy: 1, dz: 0 };
function zetSteel(plan: Plan, maat = 1) {
  steel.x = plan[PLAN.punt]!;
  steel.y = plan[PLAN.punt + 1]!;
  steel.z = plan[PLAN.punt + 2]!;
  const dx = plan[PLAN.top]! - steel.x;
  const dy = plan[PLAN.top + 1]! - steel.y;
  const dz = plan[PLAN.top + 2]! - steel.z;
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
  steel.dx = dx / l;
  steel.dy = dy / l;
  steel.dz = dz / l;
  zetVoorwerp(BOT.stok, steel.x, steel.y, steel.z, Math.atan2(steel.dz, steel.dy), -Math.asin(steel.dx), maat);
}
const houd = (p: Pose, links: boolean, ver: number, w: number) => {
  p[(links ? POSE.armL : POSE.armR) + 7] = 1.25;
  grijp(p, links, steel.x + steel.dx * ver, steel.y + steel.dy * ver, steel.z + steel.dz * ver, w, false);
};

/** Handen en gereedschap op hun plek; pas nadat het skelet staat. `werkt` is of er nu gepoetst wordt, van 0 tot 1. */
export function zetWerk(p: Pose, plan: Plan, gereedschap: Gereedschap, werkt: number, w: number, tilt = false) {
  const lengte = LENGTE[gereedschap] ?? 0;
  if (gereedschap === 'dweil') {
    zetSteel(plan);
    houd(p, false, lengte * (0.7 + 0.22 * werkt), w);
    houd(p, true, lengte * 0.72, w * werkt);
    // De doek blijft plat, en gaat mee als de dweil wordt opgetild.
    zetVoorwerp(BOT.koffer, steel.x, steel.y, steel.z, 0, 0);
  } else if (gereedschap === 'grijper') {
    zetSteel(plan);
    houd(p, false, lengte - 0.05, w);
    zetVoorwerp(BOT.koffer, -0.31, 0.77, -0.05, 0, 0);
    p[POSE.armL + 7] = 1.25;
    grijp(p, true, -0.31, 0.79, -0.05, w, false);
  } else if (gereedschap === 'kar') {
    zetVoorwerp(BOT.koffer, plan[PLAN.kar]!, plan[PLAN.kar + 1]!, plan[PLAN.kar + 2]!, 0, 0);
    zetSteel(plan, plan[PLAN.zak]!);
  }
  const metTop = gereedschap !== 'kar' && !tilt;
  grijp(p, false, plan[PLAN.handR]!, plan[PLAN.handR + 1]!, plan[PLAN.handR + 2]!, plan[PLAN.handR + 3]! * w, metTop);
  grijp(p, true, plan[PLAN.handL]!, plan[PLAN.handL + 1]!, plan[PLAN.handL + 2]!, plan[PLAN.handL + 3]! * w, metTop);
}
