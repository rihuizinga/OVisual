import { vloeiend } from '@/lib/rekenen/getal';
import { ENKEL_Y } from '../vorm/skelet';
import { glij, meng } from '../vorm/veld';
import type { Aard } from './aard';
import { ARM, POSE, VOET, zetArm, type Pose } from './pose';

export const golf = (tijd: number, traag: number, eigen: number) => Math.sin(tijd / traag + eigen * 6.283);

/** Rustig staan: ademen en af en toe op het andere been leunen. */
export function zetStaan(p: Pose, tijd: number, eigen: number, oud: boolean, aard: Aard) {
  p.fill(0);
  // Scherpere golf: een tijd op het ene been, dan rustig over naar het andere.
  const been = Math.tanh(3 * golf(tijd, 2.9 + eigen * 1.3, eigen));
  p[POSE.bekkenX] = 0.026 * been;
  p[POSE.bekkenY] = -0.014;
  p[POSE.bekkenRol] = 0.045 * been;
  p[POSE.bekkenDraai] = 0.03 * been;
  p[POSE.rugRol] = -0.06 * been;
  p[POSE.schouders] = aard.schouders;
  p[POSE.rugBuig] = (oud ? -0.2 : 0.02) + aard.rug;
  p[POSE.rugDraai] = 0.03 * golf(tijd, 4.1, eigen * 3);
  p[POSE.hoofdKnik] = (oud ? 0.16 : -0.02) - aard.rug * 0.8;
  p[POSE.hoofdRol] = 0.025 * been;
  p[POSE.hoofdDraai] = 0.07 * golf(tijd, 3.3, eigen * 5);
  zetArm(p, POSE.armL, 1, 0.04 + 0.02 * been, -0.13, 0.16, 0.24 + aard.elleboog, 0.12, 0.06, 0.42);
  zetArm(p, POSE.armR, 1, 0.02 - 0.02 * been, -0.13, 0.16, 0.2 + aard.elleboog, 0.12, 0.06, 0.42);
  for (const [voet, kant] of [
    [POSE.voetL, -1],
    [POSE.voetR, 1],
  ] as const) {
    p[voet + VOET.x] = kant * (0.012 + aard.spoor * 1.6);
    p[voet + VOET.y] = ENKEL_Y;
    p[voet + VOET.z] = kant * (eigen > 0.5 ? 0.03 : -0.03);
    p[voet + VOET.draai] = 0.13 + aard.tenen;
  }
}

/** Zo ver naar voren, en met zo'n gebogen elleboog, hangt een arm vrij van een tas. */
const [VOOR_TAS, BOVEN_TAS] = [0.1, 0.4];

/** Laat de armen naast een buik of dikke jas hangen in plaats van erin, en de rechterarm vóór een tas op de heup. */
export function maakRuimte(p: Pose, ruim = 0, tas = false) {
  const arm = POSE.armR;
  // Een gestrekte arm zwaait dan alleen naar voren; een gebogen arm blijft boven de tas en gaat iets minder ver terug.
  const grens = meng(VOOR_TAS, -0.2, glij(0.5, 1.2, p[arm + ARM.elleboog]!));
  if (tas && p[arm]! < grens) p[arm]! += (grens - p[arm]!) * 0.88;
  if (tas) p[arm + ARM.elleboog]! += Math.max(0, BOVEN_TAS - p[arm + ARM.elleboog]!) * 0.88;
  p[POSE.armL + ARM.zij]! += ruim;
  p[POSE.armR + ARM.zij]! += ruim;
}

/** Ademen hoort bij alles wat iemand doet. */
export function adem(p: Pose, tijd: number, eigen: number, diep: number) {
  const in_ = Math.sin(tijd * (1.45 + 0.3 * eigen) + eigen * 6.283);
  p[POSE.schouders]! += 0.0035 * diep * in_;
  p[POSE.rugBuig]! += 0.008 * diep * in_;
  p[POSE.hoofdKnik]! -= 0.007 * diep * in_;
}

/** Vliegen: zwevend bijna rechtop, op snelheid plat in de lucht met de armen als vleugels. */
export function zetVliegen(p: Pose, tijd: number, eigen: number, snelheid: number) {
  p.fill(0);
  const vaart = Math.min(1, snelheid / 9);
  const deining = golf(tijd, 0.62, eigen);
  p[POSE.kantel] = -0.22 - 1.02 * vaart + 0.025 * deining;
  p[POSE.til] = 0.035 * golf(tijd, 0.8, eigen);
  p[POSE.rugBuig] = 0.1 + 0.16 * vaart;
  p[POSE.bekkenKantel] = 0.04;
  p[POSE.hoofdKnik] = 0.16 + 0.62 * vaart;
  p[POSE.wapper] = 0.35 + 0.65 * vaart;
  for (const [voet, kant] of [
    [POSE.voetL, -1],
    [POSE.voetR, 1],
  ] as const) {
    const trap = kant * golf(tijd, 0.34, eigen);
    p[voet + VOET.x] = kant * -0.02;
    p[voet + VOET.y] = ENKEL_Y + 0.05 + (kant > 0 ? 0.13 * (1 - 0.45 * vaart) : 0.02) + 0.018 * trap;
    p[voet + VOET.z] = 0.13 + (kant > 0 ? 0.13 : 0) + 0.045 * trap;
    p[voet + VOET.kantel] = -0.75 - 0.3 * vaart;
  }
  for (const [arm, kant] of [
    [POSE.armL, -1],
    [POSE.armR, 1],
  ] as const) {
    const vleugel = 0.05 * golf(tijd, 0.75, eigen + kant * 0.05);
    zetArm(p, arm, 1, -0.1 - 0.3 * vaart, 0.85 + 0.12 * vaart + vleugel, 0.1, 0.3 - 0.12 * vaart, 0.4, -0.05, 0.12);
    p[arm + ARM.polsZij] = 0.12 + vleugel;
  }
}

interface Blikstand {
  bocht: number;
  blik: number;
  incheck: { uit: number; buigt: number; links: boolean };
}

/** Leunt in de bocht, en kijkt met eerst de ogen, dan het hoofd, dan het lijf. `vaart` is hoe hard het leunen telt. */
export function leunEnKijk(p: Pose, { bocht, blik, incheck }: Blikstand, vaart: number) {
  p[POSE.bekkenRol]! -= bocht * 0.07 * vaart;
  p[POSE.rugRol]! -= bocht * 0.05 * vaart;
  p[POSE.hoofdDraai]! -= Math.min(0.8, Math.max(-0.8, blik * 0.85 + bocht * 0.1));
  // Even een blik op de lezer.
  const lees = vloeiend(incheck.uit);
  p[POSE.hoofdKnik]! -= 0.24 * lees;
  p[POSE.rugBuig]! -= incheck.buigt * lees;
  p[POSE.hoofdDraai]! -= 0.26 * lees;
  if (incheck.links) p[POSE.rugDraai]! -= 0.75 * lees;
  // Wat de nek niet haalt, draait het lijf mee.
  const nek = Math.min(0.8, Math.max(-0.8, blik * 0.85));
  p[POSE.rugDraai]! -= Math.min(0.7, Math.max(-0.7, blik - nek));
}
