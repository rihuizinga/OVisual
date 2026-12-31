import type { Bouw } from './bouw';

const KOZIJN = '#f2ead7';
const STAAL = '#384449';
const MERK = '#08b3bf';

/** Dunne profielen in het vlak van de gevel. */
function lijn(b: Bouw, x: number, y: number, u: number, v: number, z: number, d: number, kleur: string) {
  b.blok((x + u) / 2, (y + v) / 2, z, Math.hypot(u - x, v - y) + d / 2, d, d, kleur, false, 0, Math.atan2(v - y, u - x));
}

function top(b: Bouw, x: number) {
  b.blok(x, 7.8, 0, 12.4, 7.8, 0.38, 'baksteen');
  for (let i = 0; i < 32; i++) {
    b.blok(x, 11.75 + i * 0.1, 0, 12.4 * (1 - (i + 0.5) / 32), 0.1, 0.38, 'baksteen');
  }
  for (const kant of [-1, 1]) {
    const draai = -kant * Math.atan2(3.2, 6.2);
    b.blok(x + kant * 3.1, 13.35, -4.8, 7.2, 0.19, 10.4, 'dak', false, 0, draai);
    b.blok(x + kant * 3.1, 13.31, 0.43, 7.2, 0.12, 0.07, '#9d8c78', false, 0, draai);
  }
  b.blok(x, 12.55, 0.21, 0.94, 1.18, 0.16, KOZIJN);
  b.blok(x, 12.55, 0.31, 0.74, 0.98, 0.05, '#5b7788');
  b.blok(x, 11.92, 0.34, 1.04, 0.09, 0.25, STAAL);
}

function bovenbouw(b: Bouw) {
  top(b, -8.8);
  top(b, 8.8);
  b.blok(1.7, 14.55, -4.3, 2.45, 7.5, 2.6, 'baksteen');
  b.blok(1.7, 17.45, -4.3, 2.58, 0.21, 2.73, KOZIJN);
  b.blok(1.7, 18.39, -4.3, 2.56, 0.18, 2.71, STAAL);
  b.blok(0, 7.8, -0.16, 5.2, 7.8, 0.18, '#475f71');
  for (let i = -2; i <= 2; i++) b.blok(i * 1.3, 7.91, 0.12, 0.31, 8.02, 0.49, 'baksteen');
  for (const y of [4.52, 7.83, 11.26]) b.blok(0, y, -0.01, 5.2, 0.48, 0.07, KOZIJN);
  for (const y of [5.72, 6.64, 9.02, 10.1]) b.blok(0, y, -0.04, 5.2, 0.065, 0.08, KOZIJN);

  // Turkooizen silhouet en de twee regels losse letters op de linkervleugel.
  const logo = [[-10.6, 9.35], [-10.2, 5.86], [-10.37, 8.94], [-9.39, 9.41],
    [-9.16, 9.95], [-9.25, 9.48], [-8.67, 9.03], [-8.88, 6.08]] as const;
  logo.slice(1).forEach(([x, y], i) => lijn(b, logo[i]![0], logo[i]![1], x, y, 0.31, 0.1, MERK));
  b.blok(-9.01, 10.2, 0.31, 0.26, 0.27, 0.1, MERK, false, 0, 0.35);
  b.tekst(-6.07, 7.86, 0.32, 4.58, 0.93, 'Stanislas', MERK, 'transparent');
  b.tekst(-6.72, 7.05, 0.32, 2.75, 0.67, 'college', MERK, 'transparent');
}

function entree(b: Bouw) {
  b.blok(0, 3.61, 0, 30, 0.58, 0.35, 'baksteen');
  b.blok(0, 3.97, 1.05, 26.6, 0.18, 3.19, KOZIJN);
  b.blok(0, 4.12, 1.05, 26.8, 0.12, 3.3, 'dak');
  b.blok(0, 3.74, 2.04, 26.2, 0.31, 0.3, '#d6c5a6');
  for (const kant of [-1, 1]) {
    b.blok(kant * 14, 1.66, 0, 2, 3.32, 0.36, 'baksteen', true);
    b.blok(kant * 12.88, 1.92, 1.14, 0.44, 3.84, 2.52, 'baksteen', true);
    b.blok(kant * 7.3, 1.66, 0, 11.4, 3.32, 0.12, 'glas', true);
    for (let i = 0; i < 5; i++) {
      const x = kant * (1.85 + i * 2.72);
      b.blok(x, 1.8, 1.05, 0.5, 3.6, 2.11, 'baksteen', true);
      b.blok(x, 1.64, 2.13, 0.26, 3.29, 0.09, KOZIJN);
      if (i === 4) continue;
      const raam = x + kant * 1.36;
      b.blok(raam, 1.65, 0.12, 0.07, 3.3, 0.09, KOZIJN);
      b.blok(raam, 2.22, 0.13, 2.23, 0.09, 0.1, KOZIJN);
      b.blok(raam, 3.24, 0.13, 2.23, 0.11, 0.1, KOZIJN);
      b.blok(raam, 3.57, 1.24, 0.86, 0.04, 0.28, 'licht');
      b.blok(x, 3.46, 2.24, 1.19, 0.29, 0.13, '#244982');
      for (const dx of [-0.48, 0.48]) {
        for (const hoek of [0, Math.PI / 4]) {
          b.blok(x + dx, 3.46, 2.32, 0.32, 0.32, 0.08, '#aa2531', false, 0, hoek);
          b.blok(x + dx, 3.46, 2.38, 0.21, 0.21, 0.05, '#ffc935', false, 0, hoek);
        }
      }
      if (i % 2) b.blok(x, 0.97, 2.3, 0.46, 0.67, 0.32, '#184638', true);
      b.blok(x, 0.4, 3.22, 0.29, 0.8, 0.29, '#9a9687', true);
    }
  }
  b.blok(0, 3.43, 2.24, 2.7, 0.39, 0.12, '#184654');
  b.tekst(0, 3.43, 2.32, 2.47, 0.29, 'HOOFDINGANG', '#ffffff', '#184654');
}

function stalling(b: Bouw) {
  b.blok(-9, 0.1, 10.1, 2.24, 0.2, 6.2, STAAL, true);
  for (let i = 0; i < 7; i++) {
    const z = 7.5 + 0.86 * i;
    const verf = ['#255678', '#502930', STAAL, '#ca8930'][i % 4]!;
    for (const x of [-9.68, -8.32]) {
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5;
        b.blok(x + 0.33 * Math.sin(a), 0.55 + 0.33 * Math.cos(a), z, 0.223, 0.045, 0.06, '#222629', false, 0, -a);
      }
    }
    lijn(b, -9.68, 0.55, -9.22, 1, z, 0.048, verf);
    lijn(b, -9.22, 1, -8.94, 0.55, z, 0.048, verf);
    lijn(b, -9.68, 0.55, -8.94, 0.55, z, 0.048, verf);
    lijn(b, -8.94, 0.55, -8.48, 1, z, 0.048, verf);
    lijn(b, -8.32, 0.55, -8.57, 1.24, z, 0.048, STAAL);
    b.blok(-8.57, 1.24, z, 0.08, 0.06, 0.58, STAAL);
    b.blok(-9.24, 1.05, z, 0.24, 0.08, 0.15, '#272625');
  }
}

function voetbal(b: Bouw) {
  for (let i = 0; i < 20; i++) {
    const hoek = i * Math.PI / 10;
    if (i % 10 === 0 || i === 9 || i === 11) continue;
    b.blok(9 + 4.1 * Math.cos(hoek), 0.25, 12 + 4.1 * Math.sin(hoek), 0.38, 0.5, 1.31, '#687262', true, -hoek);
  }
  for (const x of [4.9, 13.1]) {
    b.blok(x, 0.43, 12, 0.11, 0.86, 1.98, STAAL, true);
    for (const z of [11, 13]) b.blok(x, 0.48, z, 0.11, 0.96, 0.11, '#b83526');
    b.blok(x, 0.94, 12, 0.11, 0.11, 2.1, '#b83526');
  }
  for (const a of [0, Math.PI / 4]) b.blok(8.7, 0.14, 11.6, 0.2, 0.2, 0.2, '#c0d836', false, a, a);
}

export function gevel(b: Bouw) {
  bovenbouw(b);
  entree(b);
  stalling(b);
  voetbal(b);
  for (let i = 1; i < 24; i++) b.blok(0, 0.004, i, 30, 0.004, 0.018, '#827c71');
  for (let i = -14; i <= 14; i++) b.blok(i, 0.004, 12, 0.018, 0.004, 24, '#827c71');
  for (const x of [-13.9, 14.15]) for (const z of [6, 13, 19.8]) {
    b.blok(x, 0.07, z, 1.6, 0.14, 1.6, '#615643', true);
    b.blok(x, 2.35, z, 0.44, 4.7, 0.44, '#635043', true);
    for (let j = 0; j < 11; j++) {
      const t = j * 2.4;
      b.blok(x + 1.43 * Math.cos(t), 4.5 + j * 0.27, z + 1.43 * Math.sin(t),
        2.34, 2.36, 2.16, ['#526f32', '#658847', '#8eaa40'][j % 3]!, false, t, t);
    }
  }
}
