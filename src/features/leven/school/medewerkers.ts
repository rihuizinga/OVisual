import type { Bouw } from './bouw';

const wit = '#fff9ed', staal = '#272933', paars = '#62395c';
function plant(b: Bouw, x: number, y: number, z: number) {
  b.blok(x, y, z, .27, .23, .27, '#925035');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    b.blok(x + .18 * Math.cos(a), y + .14, z - .18 * Math.sin(a), .11, .59, .08,
      ['#467739', '#87a841', '#22452a'][i % 3]!, false, a, -.52 - i * .19);
  }
}
function stoel(b: Bouw, x: number, z: number, kant: number, hoog = false) {
  const y = hoog ? .88 : .47;
  b.blok(x, y, z, .47, .08, .45, hoog ? '#125259' : '#908780', true);
  if (!hoog) b.blok(x, .68, z + kant * .21, .47, .45, .07, '#908780');
  for (const k of [-1, 1]) for (const j of [-1, 1])
    b.blok(x + k * .17, y / 2, z + j * .17, .035, y, .035, hoog ? staal : 'hout', false, 0, k * .1);
}
export function medewerkers(b: Bouw) {
  const blok = b.blok;
  blok(0, -.05, -48.5, 30, .1, 9, '#918c84');
  blok(0, 3.55, -48.5, 30, .15, 9, wit);
  for (const x of [-15, 15]) blok(x, 1.75, -48.5, .2, 3.5, 9, wit, true);
  blok(0, 1.75, -53, 30, 3.5, .2, wit, true);
  for (let x = -13; x <= 7; x += 2) {
    blok(x, 1.95, -52.87, 1.89, 2.36, .05, '#c0dbe1');
    blok(x, 1.15, -52.82, 2, .07, .06, wit);
    blok(x, 3.46, -47, .63, .05, .63, 'licht');
  }
  blok(0, 1, -52.43, 13, .09, .76, wit, true);
  for (let x = -6; x <= 6; x++) stoel(b, x, -51.82, 1, true);
  blok(0, .79, -49, 8, .09, 1.15, wit, true);
  for (const k of [-1, 1]) {
    blok(k * 3.78, .38, -49, .1, .76, 1.14, wit);
    blok(0, 2.96, -49 + k * .51, 8, .07, .07, staal);
    for (let x = -3.5; x < 4; x++) {
      stoel(b, x, -49 + k * .9, k);
      plant(b, x, 2.85 + .15 * Math.sin(x), -49 + k * .36);
    }
  }
  for (let x = -3.5; x < 4; x++) {
    blok(x, 2.96, -49, .05, .05, 1.08, staal);
    blok(x, 2.86, -49, .02, 1.22, .02, staal);
    blok(x, 2.2, -49, .19, .29, .19, 'licht');
  }
  blok(-12, .29, -45, 5.5, .53, 1, paars, true);
  blok(-12, .68, -44.57, 5.5, .58, .2, paars);
  blok(-14.25, .29, -47.5, 1, .53, 4, paars, true);
  blok(-14.65, .68, -47.5, .2, .58, 4, paars);
  blok(-12, .24, -47, 2, .48, .72, 'hout', true);
  plant(b, -12, .59, -47);
  for (const z of [-46, -49]) {
    blok(-8, .34, z, .65, .68, 2.2, staal, true);
    for (let i = -2; i <= 2; i++) plant(b, -8, .8, z + i * .4);
  }
  for (const x of [-12, -9.7, -6, 6]) {
    const z = x < -8 ? -51 : -46.6;
    for (let i = 0; i < 12; i++) blok(x, .76, z, 1.3, .07, .18, 'hout', i === 0, i * Math.PI / 12);
    blok(x, .38, z, .16, .76, .16, staal, true);
    for (const k of [-1, 1]) stoel(b, x, z + k * .91, k);
  }
  blok(11.5, .065, -49, 7, .13, 7.8, 'hout');
  for (const x of [10, 13]) {
    blok(x, 1.18, -48, 1, .09, 3.1, wit, true);
    for (const k of [-1, 1]) {
      blok(x, .62, -48 + k * 1.49, 1, 1.1, .09, wit);
      for (let z = -49; z < -46; z++) stoel(b, x + k * .82, z, k, true);
    }
  }
  blok(11.5, 1.6, -52.77, 6, 1.3, .16, staal);
  for (let x = 9; x <= 14; x++) for (const y of [.58, 2.6]) blok(x, y, -52.52, .98, .93, .69, wit, true);
  blok(11.5, 1.07, -52.5, 6, .08, .81, staal);
  blok(9, 1.51, -52.33, .57, .81, .49, '#191a20');
  b.tekst(9, 1.7, -52.07, .41, .15, 'KOFFIE', wit, '#156383');
  blok(9, 1.2, -52, .13, .16, .13, wit);
  b.tekst(0, 2.85, -44.14, 2, .4, 'Aula', wit, '#006e80', Math.PI);
}
