import * as THREE from 'three';
import { maakToeval } from '../../fiets/toeval';
import type { Lampje } from './lichtpunten';

/** Zo breed is een ornament van punt tot punt, en zo ver hangt de bol onder de kabel. In meters, geschat naar foto's. */
export const ORNAMENT_M = 11;
const BOL = { straal: 0.5, onder: 0.45 };
type Punt = readonly [x: number, y: number];

/** Het lint van één vleugel, van het midden naar buiten: een boog, een golf, een lus en een punt omhoog. */
const LINT: readonly (readonly Punt[])[] = [
  [[0.72, -1], [0.83, -0.46], [1.25, -0.12], [1.7, -0.25], [2.05, -0.62], [2.2, -0.96]],
  [
    [2.1, -0.95], [2.28, -0.45], [2.75, -0.06], [3.25, -0.24], [3.7, -0.52], [4.1, -0.6], [4.28, -0.25], [4, -0.02], [3.72, -0.22],
    [3.84, -0.54], [4.4, -0.7], [4.95, -0.52], [5.4, -0.04],
  ],
];
/** Tussen deze twee lijnen zit het vol blauwe lampjes. */
const VLAKKEN: readonly (readonly [readonly Punt[], readonly Punt[]])[] = [
  [[[0.72, -1], [0.83, -0.46], [1.25, -0.12], [1.5, -0.16]], [[0.72, -1], [1, -0.65], [1.3, -0.4], [1.5, -0.16]]],
  [[[2.1, -0.95], [2.28, -0.45], [2.6, -0.14]], [[2.1, -0.95], [2.6, -0.75], [2.6, -0.14]]],
  [[[4.45, -0.68], [4.95, -0.52], [5.4, -0.04]], [[4.45, -0.68], [4.75, -0.3], [5.4, -0.04]]],
];
const LINT_TUSSEN_M = 0.065;
const VUL_PER_VLAK = 34;

const lijn = (punten: readonly Punt[]) => new THREE.CatmullRomCurve3(punten.map(([x, y]) => new THREE.Vector3(x, y, 0)));

function vleugel(toeval: () => number): Lampje[] {
  const uit: Lampje[] = [];
  for (const punten of LINT) {
    const kromme = lijn(punten);
    const aantal = Math.round(kromme.getLength() / LINT_TUSSEN_M);
    for (const { x, y } of kromme.getSpacedPoints(aantal)) uit.push([x, y, 0, 0]);
  }
  for (const [boven, onder] of VLAKKEN) {
    const [a, b] = [lijn(boven), lijn(onder)];
    for (let i = 0; i < VUL_PER_VLAK; i++) {
      const [ver, deel] = [toeval(), toeval()];
      const { x, y } = a.getPoint(ver).lerp(b.getPoint(ver), deel);
      uit.push([x, y, (toeval() - 0.5) * 0.08, 1]);
    }
  }
  return uit;
}

/** Alle lampjes van één ornament: twee witblauwe linten met een gouden bol ertussen. De kabel hangt op hoogte 0. */
export function ornamentlampjes(): Lampje[] {
  const toeval = maakToeval(12);
  const rechts = vleugel(toeval);
  const links = rechts.map(([x, y, z, tint]): Lampje => [-x, y, z, tint]);
  const bol = Array.from({ length: 170 }, (_, i): Lampje => {
    // Gelijk verdeeld over een bol, met een beetje rommel zoals bij een kluwen snoer.
    const y = 1 - (2 * (i + 0.5)) / 170;
    const [ring, draai] = [Math.sqrt(1 - y * y), i * 2.39996 + toeval() * 0.5];
    const r = BOL.straal * (0.9 + toeval() * 0.1);
    return [Math.cos(draai) * ring * r, y * r - BOL.onder, Math.sin(draai) * ring * r, 2];
  });
  return [...links, ...rechts, ...bol];
}
