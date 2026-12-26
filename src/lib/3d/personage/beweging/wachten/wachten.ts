import { glij, type V3 } from '../../vorm/veld';
import type { Drager } from '../hand/drager';
import { reikMetHand } from '../botten';
import { naar, POSE, VOET, zetArm, type Pose } from '../pose';

/** Eén manier van wachten: `w` is hoe sterk, `tijd` loopt door en `eigen` hoort bij de persoon. */
type Manier = (p: Pose, w: number, tijd: number, eigen: number) => void;

/** Af en toe van 0 naar 1 en terug: elke `om` seconden één keer, `duur` seconden lang. */
function soms(tijd: number, eigen: number, om: number, duur: number) {
  const t = (tijd + eigen * 97) % om;
  return glij(0, 0.45, t) * glij(duur, duur - 0.45, t);
}

const overElkaar: Manier = (p, w) => {
  zetArm(p, POSE.armL, w, 0.52, 0.02, 1.02, 1.62, 0.2, 0, 0.35);
  zetArm(p, POSE.armR, w, 0.44, 0.02, 1.0, 1.5, 0.35, 0, 0.5);
};

const inDeZakken: Manier = (p, w) => {
  zetArm(p, POSE.armL, w, -0.2, 0.16, 0.5, 0.72, 0.2, -0.2, 0.3);
  zetArm(p, POSE.armR, w, -0.2, 0.16, 0.5, 0.72, 0.2, -0.2, 0.3);
};

/** Handen op de rug, en af en toe even op de tenen. */
const opDeRug: Manier = (p, w, tijd, eigen) => {
  zetArm(p, POSE.armL, w, -0.5, 0.1, 0.95, 0.62, 0.5, 0, 0.4);
  zetArm(p, POSE.armR, w, -0.46, 0.1, 0.95, 0.72, 0.5, 0, 0.4);
  p[POSE.rugBuig]! += w * 0.05;
  opTenen(p, w * soms(tijd, eigen, 9, 1.7));
};

/** Handen losjes voor het lijf in elkaar. */
const voorHetLijf: Manier = (p, w) => {
  zetArm(p, POSE.armL, w, 0.2, -0.02, 0.62, 0.66, 0.5, 0, 0.45);
  zetArm(p, POSE.armR, w, 0.24, -0.02, 0.62, 0.7, 0.5, 0, 0.45);
};

/** Eén hand in de zij, het andere been los. */
const inDeZij: Manier = (p, w) => {
  zetArm(p, POSE.armL, w, -0.32, 0.72, 0.55, 1.62, 0.6, -0.5, 0.35);
  p[POSE.bekkenX]! += w * -0.02;
  p[POSE.bekkenRol]! += w * -0.05;
  p[POSE.rugRol]! += w * 0.06;
};

/** Kijkt af en toe op het horloge om de linkerpols. */
const opHetHorloge: Manier = (p, w, tijd, eigen) => {
  const kijkt = soms(tijd, eigen, 11, 2.6);
  zetArm(p, POSE.armR, w, -0.2, 0.16, 0.5, 0.72, 0.2, -0.2, 0.3);
  zetArm(p, POSE.armL, w * kijkt, 0.62, 0.12, 0.95, 1.55, 0.7, 0, 0.5);
  naar(p, POSE.hoofdKnik, -0.42, w * kijkt);
  naar(p, POSE.hoofdDraai, 0.24, w * kijkt);
  tikt(p, w * (1 - kijkt) * soms(tijd, eigen + 0.4, 7, 3), tijd);
};

function opTenen(p: Pose, w: number) {
  for (const voet of [POSE.voetL, POSE.voetR]) {
    p[voet + VOET.y]! += 0.035 * w;
    p[voet + VOET.kantel]! -= 0.3 * w;
    p[voet + VOET.teen]! += 0.3 * w;
  }
  p[POSE.bekkenY]! += 0.035 * w;
}

/** Tikt met de tenen van één voet op de vloer. */
function tikt(p: Pose, w: number, tijd: number) {
  p[POSE.voetL + VOET.kantel]! += 0.16 * w * (0.5 - 0.5 * Math.cos(tijd * 12));
}

const MANIEREN: readonly Manier[] = [overElkaar, inDeZakken, opDeRug, voorHetLijf, inDeZij, opHetHorloge];
const [OP_DE_RUG, VOOR_HET_LIJF] = [2, 3];

const NAAR_BUITEN: V3 = [0.8, -0.7, -0.1];
/** Waar de polsen precies komen, links en rechts, zodat handen elkaar of een zak echt raken; daarna waar de ellebogen heen wijzen. */
const POLSEN: readonly (readonly [links: V3 | null, rechts: V3, elleboog?: V3] | null)[] = [
  [[0.02, 1.14, -0.2], [-0.03, 1.17, -0.24], NAAR_BUITEN],
  [[-0.155, 1.03, -0.045], [0.155, 1.03, -0.045], [1, -0.1, 0.35]],
  [[-0.05, 0.96, 0.18], [0.045, 0.98, 0.2], [0.9, 0, 0.5]],
  [[-0.055, 0.96, -0.2], [0.065, 0.97, -0.215], [0.9, -0.2, 0.4]],
  null,
  [null, [0.155, 1.03, -0.045], [1, -0.1, 0.35]],
];

/** Pas nadat het skelet staat. Bij een buik liggen de handen verder naar voren, en met een tas op de heup nooit op de rug. */
export function legWachthanden(p: Pose, w: number, eigen: number, { ruim = 0, zijtas = false }: Drager) {
  const manier = manierVan(eigen);
  const polsen = w > 0 ? POLSEN[zijtas && manier === OP_DE_RUG ? VOOR_HET_LIJF : manier] : null;
  const dik = ruim * 0.3;
  if (!polsen) return;
  const [links, rechts, elleboog] = polsen;
  if (links) reikMetHand(p, true, links[0], links[1], links[2] - (links[2] < -0.1 ? dik : 0), w, elleboog);
  reikMetHand(p, false, rechts[0], rechts[1], rechts[2] - (rechts[2] < -0.1 ? dik : 0), w, elleboog);
}

const manierVan = (eigen: number) => Math.floor(eigen * 0.9999 * MANIEREN.length);

/** Iedereen wacht op een eigen manier en kijkt soms even om. */
export function wachten(p: Pose, w: number, tijd: number, eigen: number) {
  MANIEREN[manierVan(eigen)]!(p, w, tijd, eigen);
  const om = Math.sin(tijd / 2.1 + eigen * 6.283);
  p[POSE.hoofdDraai]! += w * 0.45 * glij(0.55, 1, om) * (eigen > 0.5 ? 1 : -1);
}
