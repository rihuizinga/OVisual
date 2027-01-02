import { SphereGeometry } from 'three';
import { draaivorm, stang, verf, zacht, type Verf, type Vorm } from '@/lib/3d/station/basis/vormen';
import type { Bouw } from '@/lib/3d/school/bouw';
import { groen, hanglamp, leuning, palm, picknick, plant, rond, rondeTafel, zitring } from '@/lib/3d/school/meubels';
import { KOZIJN, PLINT, STAAL, WIT } from '@/lib/3d/school/muren';


function kolom(b: Bouw, x: number, z: number, hoog = 3.4) {
  rond(b, x, hoog / 2, z, 0.25, hoog, WIT);
  rond(b, x, 0.6, z, 0.257, 1.2, PLINT, false);
}

/** De balie van de conciërge en de oranje gang met twee rijen ronde lampen. */
function entreehal(b: Bouw) {
  b.blok(15.6, 0.5, -3.4, 0.7, 1, 4, WIT, true);
  b.blok(15.6, 1.03, -3.4, 0.85, 0.06, 4.2, '#c9923e');
  b.blok(17, 2.9, -3.4, 3.6, 0.9, 5, WIT);
  b.blok(16, 1.25, -2.4, 0.06, 0.36, 0.55, STAAL);
  b.tekst(15.22, 0.62, -3.4, 2, 0.34, 'Receptie', WIT, '#0a6b77', -Math.PI / 2);
  b.blok(4, 0.02, -4.5, 7.4, 0.02, 5, '#8a8f93');
  for (const x of [2, 5.4]) {
    b.blok(x, 0.44, -5.4, 2, 0.08, 0.5, '#c98f2e', true);
    b.blok(x, 0.2, -5.4, 1.8, 0.4, 0.1, STAAL);
  }
  for (const x of [1, 18.4]) plant(b, x, 0, -8.4, 2, '#3a3f44');
  for (const x of [5.5, 13.5]) kolom(b, x, -7.4);
  b.tekst(10, 2.95, -8.9, 3.6, 0.34, 'Lokalen  ↑     Hal, aula, kapel  →', WIT, '#0a6b77');
}

/** Bronzen beeld van een man in een lange mantel, die met een stok onderweg is. */
function reiziger(): Vorm[] {
  const brons: Verf = { kleur: '#5b5348', ruw: 0.42, metaal: 0.75 };
  return [
    draaivorm([[0.02, 1.38], [0.13, 1.36], [0.2, 1.28], [0.19, 1.05], [0.17, 0.85], [0.21, 0.5], [0.27, 0.22], [0.25, 0.2]], [0, 0, 0],
      brons, 18).scale(1, 1, 0.78),
    stang([-0.09, 0.03, 0.06], [-0.07, 0.6, 0], 0.07, brons, 10), stang([0.1, 0.03, -0.1], [0.07, 0.6, 0], 0.07, brons, 10),
    zacht([0.11, 0.07, 0.28], [-0.09, 0, 0.11], brons, 0.03), zacht([0.11, 0.07, 0.28], [0.1, 0, -0.05], brons, 0.03),
    stang([-0.18, 1.26, 0], [-0.33, 0.98, 0.1], 0.055, brons, 9), stang([-0.33, 0.98, 0.1], [-0.38, 1.02, 0.3], 0.045, brons, 9),
    stang([0.18, 1.26, 0], [0.27, 0.95, -0.02], 0.055, brons, 9), stang([0.27, 0.95, -0.02], [0.18, 0.78, 0.14], 0.045, brons, 9),
    verf(new SphereGeometry(0.115, 18, 14).scale(0.9, 1.2, 1).translate(0, 1.55, 0.01), brons), stang([0, 1.34, 0], [0, 1.47, 0], 0.055,
      brons, 10),
    draaivorm([[0.19, 0], [0.19, 0.015], [0.12, 0.03], [0.1, 0.11], [0, 0.12]].map(([r, h]) => [r!, h! + 1.6] as const), [0, 0, 0],
      brons, 20),
    zacht([0.26, 0.36, 0.17], [0, 0.95, -0.22], brons, 0.06), stang([-0.38, 0, 0.34], [-0.38, 1.6, 0.28], 0.016, brons, 8),
  ];
}

/** De bronzen reiziger met staf en rugzak, en de paaskaars ernaast. */
function stanislas(b: Bouw, x: number, z: number) {
  b.blok(x, 0.12, z, 1, 0.24, 1, '#5a5f60', true);
  b.vorm('reiziger', reiziger, x, 0.24, z);
  b.blok(x + 1.5, 0.3, z, 0.34, 0.6, 0.34, '#d9b23e', true);
  rond(b, x + 1.5, 0.64, z, 0.32, 0.05, WIT, false);
  b.blok(x + 1.5, 1.24, z, 0.15, 1.15, 0.15, WIT);
  b.blok(x + 1.5, 1.34, z + 0.08, 0.02, 0.2, 0.01, '#7d8a6c');
  b.blok(x + 1.5, 1.4, z + 0.08, 0.11, 0.02, 0.01, '#7d8a6c');
  b.blok(x + 1.5, 1.88, z, 0.04, 0.12, 0.04, 'licht');
}

function halVanStanislas(b: Bouw) {
  for (const x of [52, 58, 64, 70]) for (const z of [-9.3, -18]) kolom(b, x, z);
  stanislas(b, 62, -15);
  for (let i = 0; i < 3; i++) {
    const x = 49.2 + i * 1.3;
    b.blok(x, 0.98, -23.9, 1.15, 1.95, 0.8, '#15181c', true);
    b.blok(x, 1.2, -23.48, 0.85, 1.2, 0.03, 'licht');
    for (let j = 0; j < 4; j++) b.blok(x, 0.75 + j * 0.3, -23.45, 0.8, 0.16, 0.03, ['#c83a3a', '#3f8f4a', '#3a6fb0',
      '#d9a02c'][(i + j) % 4]!);
  }
  b.blok(66.5, 1.7, -24.28, 2.6, 1.9, 0.05, '#1d2450');
  b.blok(67, 1.9, -24.24, 1.2, 0.5, 0.03, '#3a4da0', false, 0, 0.3);
  for (const x of [66, 69.5]) picknick(b, x, -21, 2.4);
}

/** Trappen van hout rond een bak vol planten, met de groene wand boven aan de galerij. */
function plantenhal(b: Bouw) {
  b.blok(81, 0.01, -10.6, 14.4, 0.02, 2, 'hout');
  for (const [maat, y] of [[5, 0.2], [3.9, 0.6]] as const) {
    b.blok(81, y, -15.2, maat, 0.4, maat - 0.6, '#565a5d', true);
    b.blok(81, y + 0.21, -15.2, maat + 0.05, 0.05, maat - 0.55, 'hout');
  }
  for (let i = 0; i < 16; i++) palm(b, 81 + Math.sin(i * 7) * 1.4, 0.8, -15.2 + Math.cos(i * 4) * 1.1, 1.2 + (1 + Math.cos(i * 2.3)) * 1.1);
  for (let i = 0; i < 9; i++) groen(b, 79.9 + (i % 3) * 1.1, 0.72, -16.2 + Math.floor(i / 3), i);
  for (const [x, z] of [[76.6, -17.6], [85.8, -12.6], [85.8, -17.6]] as const) picknick(b, x, z, 2.6, x < 80 ? Math.PI / 2 : 0);
  rondeTafel(b, 78, -20.8, WIT, ['#8fb848', '#33373d']);
  rondeTafel(b, 82.6, -20.8, WIT, ['#e0662c', '#33373d']);
  for (const [x, y] of [[78.4, 5.4], [81, 6.2], [83.6, 5.2]] as const) hanglamp(b, x, y, -14.5, 10.7, '#3b3f42', 0.5);
  for (let i = 0; i < 11; i++) groen(b, 76.52, 3.05, -9.7 - i * 0.95, Math.PI / 2, true);
}

function groeneHal(b: Bouw) {
  rond(b, 94.2, 0.006, -14.2, 4.8, 0.012, '#a9cf3a', false);
  for (const [x, z] of [[91.2, -11.4], [91, -17.6], [95, -18.4]] as const) zitring(b, x, z);
  for (let i = 0; i < 14; i++) b.blok(93.5 + i * 0.3, 0.13 + i * 0.26, -8, 0.32, 0.26 * (i + 1) * 0.1 + 0.1, 1.9, 'hout', i < 7);
  b.blok(95.5, 2.7, -7.05, 4.7, 0.06, 0.07, '#d6a85e', false, 0, 0.71);
}

/** De galerijen op de eerste verdieping, met de brug tussen de twee hallen. */
function galerijen(b: Bouw) {
  for (const [x1, x2, z1, z2] of [[73.8, 99.8, -6, -9.2], [73.8, 99.8, -19.8, -22.2], [73.8, 76.5, -9.2, -19.8], [87, 89, -9.2,
    -19.8]] as const) {
    b.blok((x1 + x2) / 2, 3.52, (z1 + z2) / 2, x2 - x1, 0.3, z1 - z2, 'stuc' + WIT);
    b.blok((x1 + x2) / 2, 3.69, (z1 + z2) / 2, x2 - x1, 0.04, z1 - z2, 'lino#cf9440');
    for (let x = x1 + 1.5; x < x2; x += 3) for (let z = z1 - 1.2; z > z2; z -= 3) rond(b, x, 3.36, z, 0.16, 0.03, 'licht', false);
  }
  for (const [x1, x2] of [[76.5, 87], [89, 99.8]] as const) {
    leuning(b, x1, x2, 3.7, -9.2);
    leuning(b, x1, x2, 3.7, -19.8);
  }
  for (const x of [87, 89]) leuning(b, x - 5.3, x + 5.3, 3.7, -14.5, 1);
  for (const x of [76.5, 82, 88, 94]) for (const z of [-9.2, -19.8]) kolom(b, x, z, 3.5);
  for (const x of [82, 94]) for (const z of [-9.2, -19.8]) b.blok(x, 7.2, z, 0.4, 7.2, 0.4, WIT);
  for (let x = 78; x < 99; x += 3) for (let z = -8; z > -21; z -= 3) b.blok(x, 10.74, z, 0.55, 0.03, 0.55, 'licht');
  b.blok(86.8, 10.78, -14.1, 26, 0.03, 16.3, 'plafond' + KOZIJN);
}

export function hallen(b: Bouw) {
  entreehal(b);
  halVanStanislas(b);
  plantenhal(b);
  groeneHal(b);
  galerijen(b);
}
