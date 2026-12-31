import type { Bouw } from './bouw';

export function werkplaats(b: Bouw) {
  const blok = b.blok;
  const wit = '#f6efdb', staal = '#283143', blauw = '#194789', rood = '#dd5438';
  blok(0, -.06, 3, 80, .12, 72, '#bcae9c');
  for (let z = -12; z < 25; z++) blok(0, .002, z, 32, .003, .015, '#958c80');
  for (const k of [-1, 1]) {
    blok(8.5 * k, 1.25, 16, 13, 2.5, .34, '#bfa17e', true);
    for (let j = 1; j < 20; j++) blok(8.5 * k, j * .125, 16.18, 13, .012, .02, '#806147');
    blok(2.4 * k, 1.6, 17, .05, 3.2, .05, staal);
    blok(2.4 * k, .07, 17, .65, .14, .5, staal, true);
    blok(2.4 * k, 2, 17, .83, 2.6, .05, wit);
    for (const [i, letter] of [...'REPAIR'].entries())
      b.tekst(2.4 * k, 3 - i * .33, 17.04, .33, .31, letter, blauw, wit);
    blok(2.4 * k, 1, 17.04, .83, .14, .02, rood);
  }
  b.tekst(0, .14, 19, 2.6, .44, 'Pootstraat', wit, staal);
  blok(0, 3, -11, 40, 6, 1, 'baksteen', true);
  blok(14.9, 1.4, 3, .5, 2.8, 26, 'baksteen', true);
  for (let z = -8; z < 14; z += 4) {
    blok(11, 1.8, z, .4, 3.6, .4, 'hout', true);
    for (let i = 0; i < 6; i++) blok(11, 3.8, z, 2.7, 2.9, 2.8, i % 2 ? '#687e42' : '#547035', false, i, i);
    blok(-14.9, 2, z, .24, 4, 4, wit, true);
    blok(-14.7, 2, z, .18, 2.6, 3.65, '#b4d7e3');
    blok(-14.57, 2, z, .12, 2.6, .07, staal);
    blok(-14.57, 2.5, z, .12, .07, 3.7, staal);
  }
  for (const z of [-10, 15]) blok(-9.5, 2, z, 11, 4, .3, wit, true);
  blok(-9.5, 3.94, 2.5, 11.5, .22, 25.6, staal);
  blok(-9.5, -.01, 2.5, 11, .05, 25, '#a7afad');
  for (const [z, d] of [[-3.1, 13.8], [10.6, 8.8]] as const) {
    blok(-4, 2, z, .32, 4, d, '#dfc599', true);
    for (let i = 1; i < d; i += 2) {
      const t = z - d / 2 + i;
      blok(-3.8, 2, t, .12, 1.6, 1.51, wit);
      blok(-3.71, 2, t, .08, 1.45, 1.36, '#516373');
      blok(-3.48, 2.84, t, .65, .08, 1.6, staal);
    }
  }
  blok(-4, 3.34, 5, .38, 1.32, 2.5, blauw);
  b.tekst(-3.78, 3.15, 5, 2.45, .45, 'Repair Café', wit, blauw, Math.PI / 2);
  blok(0, .8, 2, .1, 1.6, .1, staal, true);
  blok(0, 1.6, 2, 2.8, .74, .11, blauw, true);
  b.tekst(0, 1.6, 2.07, 2.74, .53, '←  Werkplaats', wit, blauw);
  for (let z = -7; z < 15; z += 3) {
    for (const x of [-12, -8]) blok(x, 3.8, z, .35, .04, 1.9, 'licht');
  }
  for (const z of [-7, -3, 1, 9, 13]) {
    blok(-9.6, .94, z, 6, .15, 1.4, 'hout', true);
    for (const x of [-12, -7]) {
      blok(x, .48, z, .18, .94, 1.25, blauw);
      blok(x, 1.18, z, .6, .31, .48, staal);
      blok(x, 1.36, z, .53, .05, .43, rood);
    }
  }
  blok(-13, .91, 5, 1.45, .14, 4, 'hout', true);
  blok(-13, .43, 5, 1.3, .86, 3.8, blauw);
  blok(-13.65, 1.91, 5, .1, 1.8, 4, staal);
  for (let i = 0; i < 9; i++) {
    const z = 3.4 + i * .4;
    blok(-13.54, 2, z, .09, .66, .09, i % 2 ? rood : '#fabb28');
    blok(-13.54, 2.35, z, .14, .11, i % 2 ? .31 : .08, '#bfc6c9');
  }
  blok(-12.9, 1.28, 5, .7, .6, 1, '#991f34');
  blok(-12.53, 1.29, 5, .05, .36, .51, '#141926');
  b.tekst(-12.49, 1.29, 5, .45, .18, 'RADIO', wit, staal, Math.PI / 2);
}
