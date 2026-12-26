import type { Meubel } from '../basis/inrichting';
import { buis, doos, draaivorm, stang, verf, voegSamen, zacht, type Drie, type Verf, type Vorm } from '../basis/vormen';
import * as THREE from 'three';
import { maakToeval } from '../basis/tekenvel';
import { DONKERSTAAL, licht, STAAL, ZWART } from './verven';

const wiel = (z: number, zijden: number): Vorm =>
  verf(new THREE.TorusGeometry(0.33, 0.022, 4, zijden).rotateY(Math.PI / 2).translate(0, 0.35, z), ZWART);

/** Fiets met de neus naar voren (+z). Elke kleur hergebruikt dezelfde vorm. */
function fietsdelen(kleur: string, [x, y, z]: Drie, zijden = 16): Vorm[] {
  const lak: Verf = { kleur, ruw: 0.35, metaal: 0.3 };
  const delen = [
    wiel(-0.55, zijden),
    wiel(0.55, zijden),
    stang([0, 0.35, -0.55], [0, 0.32, -0.05], 0.016, lak, 5),
    stang([0, 0.32, -0.05], [0, 0.82, -0.22], 0.018, lak, 5),
    stang([0, 0.32, -0.05], [0, 0.78, 0.38], 0.02, lak, 5),
    stang([0, 0.72, -0.18], [0, 0.82, 0.36], 0.018, lak, 5),
    stang([0, 0.35, 0.55], [0, 1.02, 0.33], 0.017, lak, 5),
    stang([0, 0.35, -0.55], [0, 0.74, -0.2], 0.012, lak, 5),
    stang([-0.27, 1.05, 0.22], [0.27, 1.05, 0.22], 0.013, STAAL, 5),
    stang([0, 1.02, 0.33], [0, 1.05, 0.22], 0.013, STAAL, 5),
    doos([0.14, 0.05, 0.25], [0, 0.88, -0.25], ZWART),
    doos([0.1, 0.02, 0.36], [0, 0.72, -0.56], ZWART),
  ];
  for (const deel of delen) deel.translate(x, y, z);
  return delen;
}

const FIETSKLEUREN = ['#1c1e22', '#5b1f28', '#2f4f6f', '#3b5a45', '#8a8f94', '#16181b', '#a84f2a'];

/** Rek met zeven fietsen, om en om hoog en laag. */
function fietsenrek(): Meubel {
  const toeval = maakToeval(4);
  const plekken = FIETSKLEUREN.map((kleur, i) => ({ kleur, x: (i - 3) * 0.46 + toeval() * 0.05, z: (i % 2) * 0.12 }));
  const beugels = plekken.map(({ x }, i) => doos([0.05, 0.3 + (i % 2) * 0.2, 0.5], [x + 0.06, 0, 0.62], STAAL));
  return {
    dichtbij: voegSamen([
      ...plekken.flatMap(({ kleur, x, z }) => fietsdelen(kleur, [x, 0, z])),
      ...beugels,
      doos([3.4, 0.06, 0.08], [0, 0, 0.9], STAAL),
    ]),
    ver: voegSamen([
      ...plekken.flatMap(({ kleur, x, z }) => [
        doos([0.03, 0.5, 1.5], [x, 0.2, z], { kleur, ruw: 0.6 }),
        doos([0.45, 0.03, 0.03], [x, 1, z + 0.2], STAAL),
      ]),
    ]),
    voet: [3.5, 1.9],
    hoogte: 1.1,
    zicht: 120,
  };
}

/** Rek met twee lagen fietsen, voor de stalling. */
function tweelaagsrek(): Meubel {
  const laag = (y: number, z: number, schuif: number) =>
    FIETSKLEUREN.slice(0, 6).flatMap((_, i) => fietsdelen(FIETSKLEUREN[(i + schuif) % 7]!, [(i - 2.5) * 0.42, y, z], 10));
  const staanders = [-1.3, 1.3].flatMap((x) => [
    doos([0.08, 2.4, 0.08], [x, 0, 0.8], DONKERSTAAL),
    doos([0.08, 0.06, 1.8], [x, 1.22, 0], DONKERSTAAL),
  ]);
  return {
    dichtbij: voegSamen([...laag(0.06, 0, 0), ...laag(1.3, 0.05, 3), ...staanders, doos([2.7, 0.06, 0.08], [0, 1.22, -0.7], DONKERSTAAL)]),
    ver: voegSamen([
      ...[0.06, 1.3].flatMap((y) =>
        FIETSKLEUREN.slice(0, 6).map((kleur, i) => doos([0.05, 0.75, 1.6], [(i - 2.5) * 0.42, y + 0.15, 0], { kleur, ruw: 0.6 })),
      ),
      ...staanders.map((deel) => deel.clone()),
    ]),
    fijnTot: 13,
    voet: [2.7, 1.9],
    hoogte: 2.4,
    zicht: 60,
  };
}

/** Bak met groen; een wolk van blaadjes in een paar tinten. */
function plantenbak(): Meubel {
  const toeval = maakToeval(21);
  const groen = ['#4d6b3a', '#5f7f45', '#3f5a33', '#7b9450'];
  const blad = (straal: number, i: number) => {
    const vorm = new THREE.IcosahedronGeometry(straal, 1);
    const plek = vorm.getAttribute('position');
    for (let k = 0; k < plek.count; k++) {
      const s = 0.82 + ((Math.sin(plek.getX(k) * 31 + plek.getY(k) * 17 + plek.getZ(k) * 23 + i) + 1) / 2) * 0.32;
      plek.setXYZ(k, plek.getX(k) * s, plek.getY(k) * s, plek.getZ(k) * s);
    }
    vorm.computeVertexNormals();
    return verf(vorm.translate((i - 2) * 0.36 + toeval() * 0.1, 0.78 + toeval() * 0.25, (toeval() - 0.5) * 0.3), {
      kleur: groen[i % 4]!,
      ruw: 0.9,
    });
  };
  const bak: Verf = { kleur: '#6e6a63', ruw: 0.6 };
  return {
    dichtbij: voegSamen([
      zacht([2.2, 0.56, 0.8], [0, 0, 0], bak, 0.04),
      doos([2.05, 0.02, 0.66], [0, 0.55, 0], { kleur: '#3b2f25', ruw: 1 }),
      ...[0, 1, 2, 3, 4].map((i) => blad(0.3 + toeval() * 0.12, i)),
    ]),
    ver: voegSamen([
      doos([2.2, 0.56, 0.8], [0, 0, 0], bak),
      verf(new THREE.IcosahedronGeometry(0.5, 0).scale(1.9, 0.8, 0.7).translate(0, 0.85, 0), { kleur: '#4d6b3a', ruw: 0.9 }),
    ]),
    voet: [2.2, 0.8],
    hoogte: 1.2,
  };
}

function lantaarn(): Meubel {
  return {
    dichtbij: voegSamen([
      buis(0.07, 5.2, [0, 0, 0], DONKERSTAAL, 10, 0.045),
      buis(0.13, 0.35, [0, 0, 0], DONKERSTAAL, 12),
      zacht([0.16, 0.08, 0.75], [0, 5.18, 0.3], DONKERSTAAL, 0.03),
      doos([0.12, 0.015, 0.6], [0, 5.165, 0.33], licht('#ffe6b8', 1)),
    ]),
    ver: voegSamen([buis(0.06, 5.2, [0, 0, 0], DONKERSTAAL, 5), doos([0.16, 0.08, 0.75], [0, 5.18, 0.3], licht('#ffe6b8', 0.5))]),
    voet: [0.28, 0.28],
    hoogte: 5.3,
    zicht: 250,
  };
}

const paaltje = (): Meubel => ({
  dichtbij: voegSamen([
    draaivorm(
      [
        [0.07, 0],
        [0.07, 0.85],
        [0.055, 0.92],
        [0, 0.94],
      ],
      [0, 0, 0],
      DONKERSTAAL,
      12,
    ),
    buis(0.073, 0.07, [0, 0.72, 0], { kleur: '#e8e8e4', ruw: 0.4 }, 12),
  ]),
  ver: buis(0.07, 0.94, [0, 0, 0], DONKERSTAAL, 5),
  voet: [0.16, 0.16],
  hoogte: 0.95,
  zicht: 80,
});

export const BUITEN = {
  fietsenrek: fietsenrek(),
  tweelaagsrek: tweelaagsrek(),
  plantenbak: plantenbak(),
  lantaarn: lantaarn(),
  paaltje: paaltje(),
} satisfies Record<string, Meubel>;
