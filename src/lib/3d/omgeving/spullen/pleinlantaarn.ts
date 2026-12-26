import * as THREE from 'three';
import type { Meubel } from '../../station/basis/inrichting';
import { buis, draaivorm, verf, voegSamen, type Verf, type Vorm } from '../../station/basis/vormen';
import { licht } from '../../station/onderdelen/verven';

const GIETIJZER: Verf = { kleur: '#14171a', ruw: 0.5, metaal: 0.4 };
const GLAS = licht('#ffdca0', 1);
const ARMEN = [0, 1, 2].map((i) => (i * Math.PI * 2) / 3);
/** Hoogte van de armen en hoe ver een lantaarn van de mast hangt. */
const [ARM_M, UIT_M] = [5.3, 0.62];

/** Dikke versierde voet, een slanke mast met ringen en een punt bovenop. */
const MAST: readonly (readonly [number, number])[] = [
  [0.34, 0], [0.34, 0.12], [0.27, 0.16], [0.27, 0.62], [0.31, 0.66], [0.31, 0.74], [0.19, 0.84], [0.15, 1.25], [0.2, 1.3], [0.2, 1.37],
  [0.1, 1.44], [0.085, 2.7], [0.13, 2.74], [0.13, 2.82], [0.08, 2.87], [0.065, 4.7], [0.12, 4.75], [0.12, 4.84], [0.06, 4.9],
  [0.05, 5.85], [0.1, 5.93], [0.05, 6.02], [0, 6.3],
];

/** Arm die met een krul omhoog buigt, met daarop een zeshoekige lantaarn met een puntkapje. */
function arm(hoek: number, fijn: boolean): Vorm[] {
  const krul = new THREE.CatmullRomCurve3([
    [0.04, -0.5], [0.3, -0.62], [0.55, -0.42], [UIT_M, -0.08], [UIT_M, 0.02],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const delen = [
    verf(new THREE.TubeGeometry(krul, fijn ? 10 : 4, 0.026, fijn ? 6 : 3), GIETIJZER),
    buis(0.1, 0.42, [UIT_M, 0.06, 0], GLAS, 6, 0.17),
    draaivorm([[0.21, 0.48], [0.2, 0.52], [0.07, 0.68], [0.05, 0.74], [0, 0.86]], [0, 0, 0], GIETIJZER, 6).translate(UIT_M, 0, 0),
  ];
  if (fijn) {
    delen.push(
      buis(0.12, 0.05, [UIT_M, 0.02, 0], GIETIJZER, 6),
      verf(new THREE.TorusGeometry(0.13, 0.018, 5, 14, Math.PI * 1.6).translate(0.24, -0.4, 0), GIETIJZER),
      ...[0, 1, 2, 3, 4, 5].map((i) => new THREE.BoxGeometry(0.016, 0.44, 0.016).rotateZ(-0.16).translate(0.137, 0.27, 0)
        .rotateY((i * Math.PI) / 3).translate(UIT_M, 0, 0)).map((spijl) => verf(spijl, GIETIJZER)),
    );
  }
  return delen.map((deel) => deel.translate(0, ARM_M, 0).rotateY(hoek));
}

/** Klassieke lantaarn van zwart gietijzer met drie armen, zoals op de Markt in Delft. */
export const PLEINLANTAARN: Meubel = {
  dichtbij: voegSamen([draaivorm(MAST, [0, 0, 0], GIETIJZER, 12), ...ARMEN.flatMap((hoek) => arm(hoek, true))]),
  ver: voegSamen([
    buis(0.27, 0.8, [0, 0, 0], GIETIJZER, 6), buis(0.09, 5.4, [0, 0.8, 0], GIETIJZER, 5, 0.05),
    ...ARMEN.flatMap((hoek) => arm(hoek, false)),
  ]),
  voet: [0.68, 0.68],
  hoogte: 6.3,
  zicht: 250,
};
