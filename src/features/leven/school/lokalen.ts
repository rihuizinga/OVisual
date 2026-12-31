import type { Bouw } from './bouw';

const zwart = '#232634';
const staal = '#90979b';
const wit = '#f9f6ec';
const rood = '#8f2d30';
const blauw = '#204a88';
const kwart = Math.PI / 2;
const kaften = [rood, '#da8a29', '#81a530', blauw, '#13716f', wit, '#a84529'];

/** Deuren en de brede strook midden door elk lokaal blijven vrij. */
export function lokalen(b: Bouw) {
  function vloer(x: number, z: number, kleur: string) {
    b.blok(x, -0.014, z, 12.95, 0.028, 5.94, kleur);
    for (const rij of [-1.6, 1.6]) {
      for (const dx of [-4.5, -1.5, 1.5, 4.5]) b.blok(x + dx, 3.74, z + rij, 1.25, 0.04, 0.48, 'licht');
    }
  }
  vloer(-8.5, -17, '#df973b');
  vloer(8.5, -17, '#c5cf57');
  vloer(-8.5, -23, '#81736d');
  vloer(8.5, -23, '#a6b0af');
  vloer(-8.5, -29, '#68635f');
  vloer(8.5, -29, '#ceccc1');
  leslokaal(b);
  mediatheek(b);
  muziek(b);
  techniek(b);
  kapel(b);
  practicum(b);
}

function tafel(b: Bouw, x: number, z: number, breed: number, diep: number, blad: string, buis: string) {
  b.blok(x, 0.735, z, breed, 0.055, diep, blad, true);
  for (const kant of [-1, 1]) {
    const p = z + kant * (diep / 2 - 0.07);
    b.blok(x, 0.69, p, breed, 0.05, 0.04, buis);
    b.blok(x, 0.36, p, 0.045, 0.68, 0.045, buis);
    b.blok(x, 0.035, p, breed, 0.05, 0.05, buis);
  }
}

function stoel(b: Bouw, x: number, z: number, tint: string, buis: string) {
  b.blok(x, 0.44, z, 0.43, 0.045, 0.43, tint, true);
  b.blok(x + 0.2, 0.73, z, 0.045, 0.23, 0.43, tint);
  for (const kant of [-0.16, 0.16]) {
    b.blok(x + 0.16, 0.4, z + kant, 0.035, 0.78, 0.035, buis);
    b.blok(x - 0.14, 0.22, z + kant, 0.035, 0.43, 0.035, buis);
  }
}

function laptop(b: Bouw, x: number, z: number) {
  b.blok(x, 0.78, z, 0.24, 0.026, 0.34, zwart);
  b.blok(x - 0.12, 0.89, z, 0.022, 0.22, 0.34, zwart);
  b.blok(x - 0.107, 0.89, z, 0.006, 0.2, 0.315, '#8fc6d7');
}

function leslokaal(b: Bouw) {
  b.blok(-14.69, 1.85, -17, 0.2, 3.7, 5.83, '#63ab8f', true);
  b.blok(-14.56, 1.75, -17.8, 0.08, 1.42, 2.45, staal);
  b.blok(-14.51, 1.75, -17.8, 0.03, 1.35, 2.38, wit);
  b.tekst(-14.48, 1.91, -17.8, 2.12, 0.43, 'Delft  •  1 : 10.000', blauw, wit, kwart);
  b.blok(-14.5, 1.8, -15.52, 0.17, 1.33, 1.93, zwart);
  b.tekst(-14.4, 1.8, -15.52, 1.8, 1.2, 'Hoe ver is 6 cm?', wit, '#203959', kwart);
  for (let i = 0; i < 12; i++) b.blok(-14.51, 2.96, -18.43, 0.12, 0.49, 0.12, wit, false, 0, i * Math.PI / 12);
  b.blok(-14.43, 3.02, -18.43, 0.025, 0.15, 0.022, zwart);
  b.blok(-14.43, 2.96, -18.51, 0.025, 0.022, 0.19, zwart);
  tafel(b, -12.9, -15.1, 0.9, 1.75, 'hout', zwart);
  laptop(b, -12.85, -15.2);
  for (const x of [-11, -9.1, -7.2, -5.3]) {
    for (const kant of [-1, 1]) {
      const z = -17 + kant * 1.88;
      tafel(b, x, z, 0.65, 1.48, wit, rood);
      for (const dz of [-0.36, 0.36]) stoel(b, x + 0.52, z + dz, 'hout', rood);
      if ((x < -8) === (kant < 0)) laptop(b, x, z + 0.36);
      b.blok(x, 0.775, z - 0.36, 0.3, 0.02, 0.23, kant === 1 ? blauw : wit, false, x);
    }
  }
}

function mediatheek(b: Bouw) {
  for (const z of [-19.55, -14.45]) {
    const kant = z < -17 ? 1 : -1;
    b.blok(10, 0.83, z - kant * 0.19, 8.2, 1.66, 0.05, 'hout', true);
    for (let i = 0; i <= 8; i++) b.blok(5.9 + i * 1.025, 0.83, z, 0.035, 1.66, 0.4, wit, true);
    for (let i = 0; i < 5; i++) {
      const h = 0.055 + i * 0.397;
      b.blok(10, h, z, 8.2, 0.038, 0.42, wit, true);
      if (i === 4) continue;
      for (let j = 0; j < 80; j++) {
        if ((i + j) % 17 < 3) continue;
        const hoog = 0.22 + ((j * 7 + i) % 5) * 0.027;
        const x = 5.99 + j * 0.1025 - (j % 10) * 0.008;
        b.blok(x, h + 0.02 + hoog / 2, z, 0.084, hoog, 0.24, kaften[(j + i * 4) % kaften.length]!);
      }
    }
  }
  b.blok(7, 0.49, -18.57, 2.7, 0.98, 0.8, wit, true);
  b.blok(7, 1, -18.57, 2.8, 0.06, 0.9, 'hout');
  b.tekst(7, 0.61, -18.15, 1.55, 0.34, 'Bibliotheek', '#007985', wit);
  b.blok(7.5, 1.25, -18.6, 0.52, 0.43, 0.09, zwart);
  for (const x of [4, 10.2, 12.9]) {
    tafel(b, x, -15.36, 0.98, 0.94, wit, staal);
    stoel(b, x + 0.77, -15.36, x === 4 ? '#f07830' : '#93bd46', staal);
    laptop(b, x, -15.38);
  }
}

function muziek(b: Bouw) {
  for (const x of [-5, -7, -9, -11]) {
    for (const z of [-24.68, -21.32]) {
      tafel(b, x, z, 0.41, 1.19, zwart, zwart);
      for (let i = 0; i < 28; i++) {
        const p = z - 0.54 + i * 0.04;
        b.blok(x + 0.06, 0.78, p, 0.22, 0.03, 0.038, wit);
        if (![2, 6].includes(i % 7)) b.blok(x, 0.804, p + 0.02, 0.12, 0.025, 0.023, zwart);
      }
      stoel(b, x + 0.58, z, zwart, zwart);
    }
  }
  b.blok(-14.26, 0.2, -23, 1.28, 0.4, 5.8, '#b33728', true);
  b.blok(-14.2, 0.92, -22.1, 0.86, 1.07, 1.65, zwart);
  b.blok(-13.68, 1.12, -22.1, 0.25, 0.06, 1.45, wit);
  b.blok(-14.2, 0.78, -24.44, 0.72, 0.77, 0.77, '#925327');
  for (const z of [-25.16, -23.76]) {
    b.blok(-14.1, 1, z, 0.04, 1.2, 0.04, staal);
    b.blok(-14.1, 1.6, z, 0.47, 0.035, 0.45, '#d4a449', false, 0, 0.16);
  }
}

function techniek(b: Bouw) {
  for (const x of [5, 9, 13]) {
    tafel(b, x, -24.92, 3.15, 1.05, wit, zwart);
    b.blok(x, 1.82, -25.72, 3.6, 1.57, 0.07, blauw);
    for (const dx of [-0.86, 0, 0.86]) {
      for (const zijde of [-0.33, 0.33]) b.blok(x + dx + zijde, 1.22, -25, 0.04, 0.9, 0.05, zwart);
      b.blok(x + dx, 1.64, -25, 0.7, 0.12, 0.09, blauw);
      b.blok(x + dx, 0.83, -24.94, 0.68, 0.12, 0.64, zwart);
      b.blok(x + dx, 1.3, -25, 0.63, 0.04, 0.04, staal);
      b.blok(x + dx, 1.27, -25, 0.14, 0.16, 0.12, zwart);
      b.blok(x + dx, 1.88, -25, 0.18, 0.35, 0.35, dx === 0 ? '#f66e22' : '#05b8cb');
    }
    tafel(b, x, -21.28, 2.4, 1.17, 'hout', zwart);
    laptop(b, x - 0.73, -21.32);
    b.blok(x, 0.94, -21.28, 0.64, 0.21, 0.48, staal);
    for (const dx of [-0.23, 0.23]) {
      for (const dz of [-0.28, 0.28]) b.blok(x + dx, 0.89, -21.28 + dz, 0.24, 0.24, 0.12, '#ffc51c');
      b.blok(x + dx, 1.25, -21.28, 0.05, 0.48, 0.05, blauw, false, 0, dx);
    }
  }
}

function kapel(b: Bouw) {
  for (const x of [-5, -6.5, -8, -9.5, -11]) {
    for (const z of [-30.91, -27.09]) {
      b.blok(x, 0.45, z, 0.48, 0.08, 1.55, 'hout', true);
      b.blok(x + 0.23, 0.49, z, 0.065, 0.96, 1.55, '#64381b');
      for (const dz of [-0.73, 0.73]) b.blok(x, 0.26, z + dz, 0.49, 0.52, 0.07, '#62361c');
    }
  }
  b.blok(-14.74, 1.85, -29, 0.24, 3.7, 5.84, 'baksteen', true);
  for (const kant of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const h = 1.8 + Math.cos(i * 0.55) * 0.5;
      b.blok(-14.53, 1 + h / 2, -29 + kant * (0.9 + i * 0.138), 0.15, h, 0.11, staal);
    }
  }
  b.blok(-14.5, 2.14, -29, 0.1, 1.32, 0.1, 'hout');
  b.blok(-14.5, 2.44, -29, 0.1, 0.1, 0.86, 'hout');
  b.blok(-13.88, 0.49, -29, 0.72, 0.98, 1.52, 'hout', true);
  b.blok(-13.88, 1, -29.48, 0.06, 0.4, 0.06, wit);
  b.blok(-13.88, 1.23, -29.48, 0.035, 0.09, 0.035, 'licht');
}

function practicum(b: Bouw) {
  for (const z of [-30.95, -27.05]) {
    for (const x of [5, 9, 13]) {
      b.blok(x, 0.45, z, 3.1, 0.9, 1.32, wit, true);
      b.blok(x, 0.92, z, 3.17, 0.08, 1.35, rood);
      b.blok(x, 0.97, z, 3.19, 0.06, 1.38, wit);
      b.blok(x, 1.39, z, 0.42, 0.78, 0.22, staal);
      for (const kant of [-1, 1]) {
        b.blok(x + kant * 0.25, 1.48, z, 0.27, 0.04, 0.045, '#397858');
        b.blok(x + kant * 0.38, 1.43, z, 0.04, 0.13, 0.04, staal);
        b.blok(x + kant * 0.88, 1.05, z, 0.57, 0.1, 0.28, blauw);
        for (let i = 0; i < 5; i++) {
          const px = x + kant * 0.88 + i * 0.1 - 0.2;
          b.blok(px, 1.19, z, 0.07, 0.19, 0.07, 'glas');
          b.blok(px, 1.3, z, 0.07, 0.035, 0.07, blauw);
        }
      }
    }
  }
}
