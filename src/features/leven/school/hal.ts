import type { Bouw } from './bouw';

const wit = '#f6f1e7';
const staal = '#35383b';
const goud = '#d6a85e';
const blad = ['#497a34', '#6c9534', '#386039', '#9eb640'];
const tau = Math.PI * 2;

function kolom(b: Bouw, x: number, z: number) {
  b.blok(x, 0.62, z, 0.54, 1.24, 0.54, '#939490', true);
  b.blok(x, 2.45, z, 0.53, 2.42, 0.53, wit);
}

function galerij(b: Bouw) {
  for (const kant of [-1, 1]) {
    const x = kant * 10.55;
    b.blok(kant * 12.75, 3.8, -7, 4.5, 0.38, 13.9, wit);
    b.blok(x, 4.47, -6.1, 0.045, 0.96, 11.6, 'glas');
    b.blok(x, 4.98, -6.1, 0.09, 0.07, 11.7, goud);
    for (let i = 0; i <= 8; i++) b.blok(x, 4.47, -0.3 - i * 1.45, 0.055, 1, 0.055, wit);
    for (const z of [-2, -7, -11.9]) kolom(b, kant * 10.9, z);
    for (const z of [-3, -9]) {
      b.blok(14.78 * kant, 5.3, z, 0.15, 2.6, 2.5, '#26304f');
      b.blok(14.68 * kant, 5.55, z, 0.05, 1.6, 1.9, '#c3c4af');
    }
  }
  b.blok(0, 3.8, -12.94, 21, 0.38, 2.1, wit);
  b.blok(0, 5.9, -13.8, 29.7, 3.82, 0.14, wit);
  for (let i = -6; i <= 6; i++) b.blok(i * 1.55, 5.75, -13.7, 1.45, 2.13, 0.05, '#5f645b');
  b.blok(0, 4.48, -11.94, 20.99, 0.99, 0.05, 'glas');
  b.blok(0, 5, -11.94, 20.99, 0.075, 0.085, goud);
  for (let i = -7; i <= 7; i++) b.blok(1.48 * i, 4.48, -11.94, 0.05, 1, 0.05, wit);
  b.blok(0, 4.35, -11.78, 13, 1.48, 0.21, blad[2]!);
  for (let i = 0; i < 80; i++) {
    b.blok(-6.19 + (i % 20) * 0.65, 3.78 + Math.floor(i / 20) * 0.36, -11.6 + Math.cos(i) * 0.06,
      0.67, 0.4, 0.22, blad[Math.floor(2 + 1.9 * Math.sin(i * 2.12))]!, false, 0, Math.sin(i) * 0.16);
  }
  b.tekst(0, 3.38, -11.72, 4.5, 0.42, 'Leslokalen   •   Aula   ↑', wit, '#233651');
}

function groen(b: Bouw) {
  b.blok(-4.3, 0.18, -8.4, 3.9, 0.36, 4, '#595958', true);
  b.blok(-4.3, 0.395, -8.4, 4, 0.07, 4.1, 'hout');
  b.blok(-4.3, 0.56, -8.4, 3.2, 0.34, 3.3, '#504842');
  for (let i = 0; i < 35; i++) {
    const x = -4.3 + Math.sin(i * 7) * 1.14;
    const z = -8.4 + Math.cos(i * 4) * 1.22;
    const h = 0.52 + (1 + Math.cos(i * 2.3)) * 0.92;
    b.blok(x, 0.73 + h / 2, z, 0.032, h, 0.032, blad[2]!);
    b.blok(x, 0.71 + h, z, 0.48, 0.98, 0.12, blad[i % 4]!, false, i, 1.12 * Math.sin(i));
  }
  for (const [x, z] of [[4.5, -4.2], [6.8, -5.9], [4, -10.5]] as const) {
    for (let i = 0; i < 16; i++) {
      const t = i * tau / 16;
      b.blok(x + Math.sin(t), 0.225, z + Math.cos(t), 0.5, 0.45, 0.55, '#79a83c', false, t);
    }
    b.blok(x, 0.17, z, 1.77, 0.32, 1.77, '#79a83c', true);
  }
}

function beeld(b: Bouw) {
  const x = -3.1;
  const z = -3.35;
  const brons = '#494b4b';
  b.blok(x, 0.28, z, 0.9, 0.56, 0.9, '#716357', true);
  b.blok(x, 0.59, z, 0.99, 0.07, 0.99, brons);
  for (const s of [-1, 1]) {
    b.blok(x + 0.11 * s, 0.93, z, 0.105, 0.65, 0.13, brons, false, 0, s * 0.25);
    b.blok(x + 0.18 * s, 1.52, z, 0.1, 0.48, 0.14, brons, false, 0, s * 0.52);
  }
  b.blok(x, 1.41, z, 0.34, 0.65, 0.26, brons, false, -0.24, 0.06);
  b.blok(x, 1.88, z, 0.23, 0.3, 0.22, brons, false, -0.46);
  b.blok(x - 0.34, 1.06, z + 0.14, 0.04, 1.04, 0.04, brons, false, 0, 0.52);
  b.blok(x - 0.87, 0.52, z, 0.1, 1.04, 0.1, goud, true);
  b.blok(x - 0.87, 1.05, z, 0.34, 0.06, 0.34, goud);
  b.blok(x - 0.87, 1.42, z, 0.13, 0.69, 0.13, wit);
  b.blok(x - 0.87, 1.8, z, 0.036, 0.09, 0.036, 'licht');
}

function balie(b: Bouw, x: number, z: number, eten: boolean) {
  b.blok(x, 0.48, z, 6, 0.96, 0.8, 'hout', true);
  b.blok(x, 1, z, 6.1, 0.08, 0.9, staal);
  b.blok(x, 0.74, z + 0.41, 5.99, 0.46, 0.04, staal);
  b.tekst(x, 0.73, z + 0.44, 2.8, 0.36, eten ? 'KANTINE' : 'RECEPTIE', wit, staal);
  b.blok(x - 1, 1.21, z, 0.08, 0.34, 0.08, staal);
  b.blok(x - 1, 1.39, z, 0.59, 0.36, 0.07, staal, false, 0.18);
  if (!eten) return;
  b.blok(x, 1.78, -43.72, 6, 3.56, 0.14, 'hout');
  b.blok(x, 1.38, -43.55, 4.8, 1.52, 0.13, wit);
  b.blok(x + 1.35, 1.3, z, 2.31, 0.52, 0.64, 'glas');
  for (let i = 0; i < 6; i++) {
    b.blok(x + 0.44 + i * 0.365, 1.15, z, 0.28, 0.17, 0.25, goud);
  }
  b.tekst(x, 2.54, -43.6, 4.4, 0.57, 'Broodjes     •     Fruit     •     Sap', wit, staal);
}

function banken(b: Bouw, x: number, z: number) {
  b.blok(x, 0.74, z, 3.2, 0.09, 0.93, goud, true);
  for (const kant of [-1, 1]) {
    b.blok(x, 0.43, z + kant * 0.87, 3.2, 0.08, 0.4, goud, true);
    for (const p of [-1, 1]) {
      b.blok(x + kant * 1.24, 0.35, z + p * 0.19, 0.11, 0.72, 0.11, staal, false, 0, 0.21 * kant);
      b.blok(x + kant * 1.24, 0.21, z + p * 0.87, 0.11, 0.42, 0.11, staal);
    }
  }
  b.blok(x, 0.8, z, 0.49, 0.02, 0.31, staal);
  b.blok(x, 0.95, z - 0.15, 0.49, 0.29, 0.02, staal);
}

function langeTafel(b: Bouw, x: number) {
  const kleuren = ['#da5234', '#efa633', '#454980'];
  b.blok(x, 0.74, -37.5, 1.05, 0.08, 7.8, '#5058ad', true);
  for (const s of [-1, 1]) {
    for (const z of [-34, -37.5, -41]) b.blok(x + s * 0.39, 0.35, z, 0.065, 0.7, 0.065, staal);
    for (let i = 0; i < 9; i++) {
      const z = -34 - i * 0.88;
      const kleur = kleuren[(i + 1 + s) % 3]!;
      b.blok(x + s * 0.85, 0.47, z, 0.47, 0.06, 0.48, kleur, true);
      b.blok(x + s * 1.06, 0.72, z, 0.05, 0.47, 0.47, kleur);
      for (const p of [-1, 1]) b.blok(x + s * 0.85, 0.22, z + p * 0.18, 0.34, 0.44, 0.03, '#8e9193');
    }
  }
  for (const z of [-35, -38, -40]) b.blok(x, 0.85, z, 0.3, 0.14, 0.41, staal);
}

function aula(b: Bouw) {
  for (const x of [-4.6, 4.6]) langeTafel(b, x);
  balie(b, 11, -41.5, true);
  for (const z of [-33, -36, -39, -42]) {
    b.blok(0, 6.1, z, 29.8, 0.22, 0.22, '#82462c');
    for (const s of [-1, 1]) b.blok(s * 7.4, 6.9, z, 14.92, 0.23, 0.23, '#82462c', false, 0, -s * 0.1);
    b.blok(-9, 1.84, z, 0.16, 3.68, 0.16, staal, true);
    b.blok(-9, 4.42, z, 0.06, 1.1, 0.06, staal);
    b.blok(-11.8, 3.53, z, 1, 0.05, 1, 'licht');
  }
  b.blok(-11.93, 3.75, -38, 6, 0.38, 11.8, 'hout');
  b.blok(-8.95, 4.97, -38, 0.11, 0.09, 11.8, staal);
  for (let i = 0; i < 48; i++) b.blok(-8.95, 4.44, -32.2 - i * 0.245, 0.03, 1, 0.03, staal);
  for (let i = 0; i < 3; i++) b.blok(-13.8 - i * 0.34, 0.09 + i * 0.09, -38, 0.49, (i + 1) * 0.18, 10.2, 'hout', true);
}

export function hal(b: Bouw) {
  for (const z of [-7, -38]) {
    const d = z === -7 ? 14 : 12;
    b.blok(0, -0.015, z, 30, 0.03, d, z === -7 ? '#a4a49a' : '#dbbb48');
    b.blok(0, 7.8, z, 30, 0.22, d, wit);
    for (let x = -12; x < 14; x += 3) {
      for (const dz of [-4, 0, 4]) b.blok(x, 7.67, z + dz, 0.45, 0.04, 0.45, 'licht');
    }
  }
  b.blok(0, 0.004, -1.6, 29.8, 0.008, 2.5, 'hout');
  b.blok(0, 0.004, -11.9, 29.8, 0.008, 2, 'hout');
  balie(b, 9.5, -4.4, false);
  for (const x of [-13, -8.65, 8.15, 12.85]) banken(b, x, -9.35);
  galerij(b);
  groen(b);
  beeld(b);
  aula(b);
}
