import { CylinderGeometry, TorusGeometry } from 'three';
import { buis, doos, stang, verf, zacht, type Verf, type Vorm } from '@/lib/3d/station/basis/vormen';
import type { Bouw } from '@/lib/3d/school/bouw';

const STAALBUIS: Verf = { kleur: '#9da3a6', ruw: 0.35, metaal: 0.8 };

/** Beugel voor één fietswiel. */
const beugel = (): Vorm[] => [-0.05, 0.05].flatMap((x) => [
  stang([x, 0, 0.25], [x, 0.42, 0.12], 0.009, STAALBUIS, 5), stang([x, 0.42, 0.12], [x, 0.42, -0.12], 0.009, STAALBUIS, 5),
  stang([x, 0.42, -0.12], [x, 0, -0.25], 0.009, STAALBUIS, 5),
]);
const rekbord = (): Vorm[] => [
  stang([0, 0, 0], [0, 2, 0], 0.03, STAALBUIS, 8), doos([0.4, 0.3, 0.02], [0, 1.7, 0.03], { kleur: '#f2f2ee', ruw: 0.5 }),
];

/** De grote stalling naast de lange gevel: dubbele rijen rekken met een pad ertussen. */
function stalling(b: Bouw) {
  for (const x of [-6, -13.5, -21]) {
    b.blok(x, 0.45, -24, 3.2, 0.9, 38, 'geen#8b9296', true);
    for (const kant of [-1, 1]) {
      b.blok(x + kant * 0.3, 0.03, -24, 0.05, 0.05, 38, '#8b9296');
      for (let i = 0; i < 58; i++) {
        const z = -5.5 - i * 0.64;
        b.vorm('beugel', beugel, x + kant * 0.45, 0, z, Math.PI / 2);
        if ((i * 7 + Math.abs(Math.round(x)) + kant) % 5 > 1) b.fiets(x + kant * 0.95, z, -kant * Math.PI / 2);
      }
    }
    b.vorm('rekbord', rekbord, x, 0, -4.6);
  }
}

/** Lage zitrand van open betonblokken met een donkere plank erop. */
const zitrand = (): Vorm[] => [
  zacht([4.5, 0.09, 0.5], [0, 0.46, 0], { kleur: '#57534c', ruw: 0.9 }, 0.02), zacht([4.4, 0.09, 0.46], [0, 0, 0], { kleur: '#8f8a80',
    ruw: 0.95 }, 0.015),
  ...Array.from({ length: 9 }, (_, j) => zacht([0.11, 0.4, 0.46], [-2.13 + j * 0.533, 0.07, 0], { kleur: j % 2 ? '#8a857b' : '#949085',
    ruw: 0.95 }, 0.012)),
];

/** Scooter met ronde banden, een treeplank en een zadel voor twee. */
function bouwScooter(kleur: string): Vorm[] {
  const [lak, zwart]: [Verf, Verf] = [{ kleur, ruw: 0.25 }, { kleur: '#17181a', ruw: 0.7 }];
  const wiel = (z: number) => [
    verf(new TorusGeometry(0.19, 0.055, 8, 22).rotateY(Math.PI / 2).translate(0, 0.245, z), zwart),
    verf(new CylinderGeometry(0.13, 0.13, 0.06, 16).rotateZ(Math.PI / 2).translate(0, 0.245, z), STAALBUIS),
  ];
  return [
    ...wiel(-0.58), ...wiel(0.62), zacht([0.3, 0.1, 0.62], [0, 0.27, 0.12], lak, 0.04), zacht([0.36, 0.36, 0.72], [0, 0.4, -0.45], lak,
      0.13),
    zacht([0.3, 0.12, 0.7], [0, 0.73, -0.42], zwart, 0.055), zacht([0.38, 0.62, 0.1], [0, 0.66, 0.5], lak, 0.045, { draai: [-14, 0, 0] }),
    zacht([0.2, 0.12, 0.34], [0, 0.44, 0.64], lak, 0.05), stang([0, 0.3, 0.6], [0, 1.02, 0.42], 0.03, zwart, 8),
    stang([-0.33, 1.05, 0.4], [0.33, 1.05, 0.4], 0.018, zwart, 8), zacht([0.24, 0.17, 0.16], [0, 0.98, 0.44], lak, 0.06),
    buis(0.06, 0.02, [0, 0, 0], { kleur: '#f4f1e2', ruw: 0.2 }, 16).rotateX(Math.PI / 2).translate(0, 1.06, 0.52),
  ];
}

/** De oprijlaan: een rij bomen met een lage zitrand tussen de stalling en de klinkers, en een schutting achter de fietsen. */
function oprijlaan(b: Bouw) {
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-30 + i * 4.8, i % 2 ? 4.3 : 3.7];
    b.boom(x, 2.2);
    b.blok(x, 0, 2.2, 1.9, 0.05, 1.9, '#4f4234');
    b.blok(x + 2, 0.3, z, 4.5, 0.5, 0.5, 'geen#8d887e', true);
    b.vorm('zitrand', zitrand, x + 2, 0, z);
  }
  for (const [i, kleur] of ['#2a2d31', '#8f9598', '#7c2c31', '#2a2d31'].entries()) {
    b.blok(-7.5 + i * 1.1, 0.5, 5.6, 0.4, 0.8, 1.5, 'geen' + kleur, true);
    b.vorm('scooter' + kleur, () => bouwScooter(kleur), -7.5 + i * 1.1, 0, 5.6);
  }
  b.blok(-28.6, 0.9, -24, 0.1, 1.8, 42, 'geen#6c5b46', true);
  for (let z = -45; z < -3; z += 2.5) b.blok(-28.6, 0.95, z, 0.12, 1.9, 0.12, 'hout#a08a70');
  for (let i = 0; i < 9; i++) b.blok(-28.5, 0.16 + i * 0.2, -24, 0.025, 0.17, 42, 'hout#8f7c66');
}

export function fietsplein(b: Bouw) {
  stalling(b);
  oprijlaan(b);
}
