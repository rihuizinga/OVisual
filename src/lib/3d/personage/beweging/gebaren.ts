import type { Gebaar } from '../../wereld/typen';
import { naar, POSE, zetArm, type Pose } from './pose';

/** Een gebaar legt zijn bewegingen over staan, lopen of zitten heen; `w` is hoe ver het al begonnen is. */
type Beweging = (p: Pose, w: number, tijd: number, eigen: number) => void;

const golf = (tijd: number, traag: number, eigen: number) => Math.sin(tijd / traag + eigen * 6.283);
const puls = (x: number) => Math.max(0, x) ** 3;

/** Handen onderstrepen wat iemand zegt: om de beurt groot en klein, nooit precies hetzelfde. */
const praten: Beweging = (p, w, tijd, eigen) => {
  const maat = 0.5 + 0.5 * golf(tijd, 1.9, eigen);
  const tik = golf(tijd, 0.24, eigen) * (0.4 + 0.6 * puls(golf(tijd, 0.83, eigen)));
  const rechts = w * (0.35 + 0.65 * maat);
  const links = w * (0.9 - 0.75 * maat);
  zetArm(p, POSE.armR, rechts, 0.42 + 0.1 * tik, 0.0, 0.32 + 0.22 * golf(tijd, 0.7, eigen), 1.28 + 0.16 * tik, -0.75, 0.1 * tik, 0.32);
  zetArm(p, POSE.armL, links, 0.36 - 0.1 * tik, 0.02, 0.36 + 0.2 * golf(tijd, 0.6, eigen * 2), 1.2 - 0.18 * tik, -0.7, 0.1, 0.35);
  p[POSE.rugDraai]! += w * 0.07 * golf(tijd, 1.4, eigen);
  p[POSE.rugBuig]! += w * -0.03 * maat;
  p[POSE.hoofdKnik]! += w * (0.05 * golf(tijd, 0.31, eigen) * maat - 0.02);
  p[POSE.hoofdRol]! += w * 0.06 * golf(tijd, 1.1, eigen * 3);
  p[POSE.hoofdDraai]! += w * 0.08 * golf(tijd, 0.9, eigen);
};

/** Knikt af en toe, met het hoofd iets schuin. */
const luisteren: Beweging = (p, w, tijd, eigen) => {
  const knikt = puls(golf(tijd, 1.05, eigen));
  p[POSE.hoofdKnik]! += w * (-0.2 * knikt * (0.5 + 0.5 * Math.sin(tijd * 8.5)));
  p[POSE.hoofdRol]! += w * (eigen > 0.5 ? 0.1 : -0.1);
  p[POSE.rugBuig]! += w * -0.035;
};

const zwaaien: Beweging = (p, w, tijd, eigen) => {
  const heen = Math.sin(tijd * 9 + eigen * 6);
  zetArm(p, POSE.armR, w, 0.35, 1.12, -1.25, 1.72 + 0.26 * heen, 0.1, 0.05, 0.08);
  naar(p, POSE.armR + 6, 0.22 * heen, w);
  p[POSE.rugRol]! += w * 0.05;
  p[POSE.hoofdRol]! += w * -0.06;
};

const telefoon: Beweging = (p, w, tijd, eigen) => {
  const duim = golf(tijd, 0.5, eigen) * 0.03;
  zetArm(p, POSE.armR, w, 0.4, -0.08, 0.5, 1.72 + duim, -1.35, 0.12, 0.85);
  naar(p, POSE.hoofdKnik, -0.42 + duim, w);
  naar(p, POSE.hoofdDraai, -0.1, w * 0.8);
  p[POSE.rugBuig]! += w * -0.06;
};

const koffie: Beweging = (p, w, tijd, eigen) => {
  const slok = Math.min(1, puls(golf(tijd, 1.7, eigen)) * 1.6);
  zetArm(p, POSE.armR, w, 0.3 + 0.52 * slok, -0.02 + 0.12 * slok, 0.4 + 0.22 * slok, 1.36 + 0.74 * slok, 0, 0.05 + 0.12 * slok, 0.95);
  p[POSE.hoofdKnik]! += w * 0.13 * slok;
};

const kijken: Beweging = (p, w, tijd, eigen) => {
  const om = Math.tanh(2.2 * golf(tijd, 1.6, eigen));
  p[POSE.hoofdDraai]! += w * 0.55 * om;
  p[POSE.rugDraai]! += w * 0.22 * om;
  p[POSE.hoofdKnik]! += w * 0.1 * (0.6 + golf(tijd, 2.3, eigen));
};

/** Armen over elkaar of handen in de zakken, en soms even omkijken. */
const wachten: Beweging = (p, w, tijd, eigen) => {
  if (eigen < 0.5) {
    zetArm(p, POSE.armL, w, 0.52, 0.02, 1.02, 1.62, 0.2, 0, 0.35);
    zetArm(p, POSE.armR, w, 0.44, 0.02, 1.0, 1.5, 0.35, 0, 0.5);
  } else {
    zetArm(p, POSE.armL, w, -0.2, 0.16, 0.5, 0.72, 0.2, -0.2, 0.3);
    zetArm(p, POSE.armR, w, -0.2, 0.16, 0.5, 0.72, 0.2, -0.2, 0.3);
  }
  p[POSE.hoofdDraai]! += w * 0.45 * puls(golf(tijd, 2.1, eigen));
};

export const GEBAREN: Partial<Record<Gebaar, Beweging>> = { praten, luisteren, zwaaien, telefoon, koffie, kijken, wachten };
