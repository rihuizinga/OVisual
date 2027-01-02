import { entree } from '@/lib/3d/school/entree';
import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { gevel, KOZIJN, STAAL, zadeldak } from '@/lib/3d/school/muren';

const BETON = '#d3cec1';
const KWART = Math.PI / 2;
const NAAM = '#45d6dc';

/** De twee oude vleugels met puntdak, met daartussen de smalle hoge ramen en de schoorsteen. */
function voorbouw(b: Bouw) {
  for (const x of [4.25, 14.75]) {
    b.blok(x, 7.25, -5.5, 8.5, 7.1, 0.35, 'baksteen');
    zadeldak(draai(b, x, -26, KWART), 10.8, 41, 8.5, 2.9);
    b.blok(x, 12.2, -5.2, 0.9, 1, 0.1, KOZIJN);
    b.blok(x, 12.2, -5.13, 0.7, 0.8, 0.06, '#5b7788');
  }
  b.blok(9.5, 7.25, -6, 2.9, 7.1, 0.1, '#4a6273');
  for (let i = 0; i <= 4; i++) b.blok(8.3 + i * 0.6, 7.4, -5.7, 0.18, 7.4, 0.45, 'baksteen');
  for (const y of [5, 7.2, 9.6]) b.blok(9.5, y, -5.9, 2.5, 0.16, 0.1, KOZIJN);
  b.blok(9.5, 10.9, -26, 2.4, 0.2, 41, STAAL);
  b.blok(12.4, 13, -9.5, 2.2, 8, 2.2, 'baksteen');
  b.blok(12.4, 17.1, -9.5, 2.35, 0.3, 2.35, KOZIJN);
  b.tekst(5.3, 8.6, -5.28, 4.6, 0.95, 'Stanislas', NAAM, 'transparent');
  b.tekst(4.6, 7.75, -5.28, 2.7, 0.66, 'college', NAAM, 'transparent');
  gevel(draai(b, 0, -26, -KWART), 41);
  gevel(draai(b, 19, -28, KWART), 37);
  gevel(draai(b, 9.5, -46.5, Math.PI), 19);
}

/** Het lichte gebouw uit de jaren zestig, met de lokalen aan de parkkant en de halve maan aan de achterkant. */
function betonbouw(b: Bouw) {
  const steen = { steen: BETON, vak: 1.35, stijl: '#e9e3cf' };
  gevel(draai(b, 49.1, 0), 49.2, steen);
  gevel(draai(b, 21.75, 0), 5.5, { ...steen, van: 3.6, lagen: 2 });
  b.blok(20, 1.75, 0, 2.2, 3.5, 0.3, 'beton' + BETON, true);
  gevel(draai(b, 84.8, 1.8), 22.2, steen);
  gevel(draai(b, 46.3, -9.2, Math.PI), 54.6, { ...steen, van: 3.6, lagen: 2 });
  gevel(draai(b, 77.1, -31.1, Math.PI), 6.9, steen);
  gevel(draai(b, 94.4, -31.1, Math.PI), 11.1, steen);
  gevel(draai(b, 84.4, -31.1, Math.PI), 11, { ...steen, van: 3.6, lagen: 2 });
  b.blok(46.3, 10.9, -4.6, 54.8, 0.2, 9.4, '#bdb9af');
  b.blok(86.8, 10.9, -14.6, 26.4, 0.2, 33.2, '#bdb9af');
  for (const [x, z] of [[73.7, 1], [95.9, 1]] as const) b.blok(x, 5.4, z, 0.3, 10.8, 1.8, 'beton' + BETON, true);
  b.blok(104.4, 5.4, -13, 9, 10.8, 27, 'beton' + BETON, true);
  for (let i = 0; i < 6; i++) b.blok(82 + i * 2.5, 11.4, -16, 1.6, 0.9, 1.6, '#eceae2');
}

/** De schuine vleugel langs de weg: rode kopgevel en zonnepanelen op het dak. */
function schuineVleugel(b: Bouw) {
  const hier = draai(b, 109.5, -17.1, -1.179);
  gevel(draai(hier, 0, 4), 46);
  gevel(draai(hier, 0, -4, Math.PI), 46);
  for (const kant of [-1, 1]) hier.blok(kant * 23, 5.4, 0, 0.3, 10.8, 8.2, 'stuc#9c2f2a', true);
  zadeldak(hier, 10.8, 46, 8.2, 2.2);
  const schuin = Math.atan2(2.2, 4.1);
  for (let i = -10; i <= 10; i++) hier.blok(i * 2, 12.15, 2.05, 3.6, 0.08, 1.7, '#22365c', false, KWART, schuin);
}

/** De bibliotheekvleugel langs het water en de aula met haar puntdak. */
function achterbouw(b: Bouw) {
  gevel(draai(b, 39, -46, Math.PI), 36, { lagen: 1, vak: 1.9, raam: 1.5 });
  gevel(draai(b, 21, -36.5, -KWART), 19, { lagen: 1 });
  b.blok(39, 3.8, -36.5, 36.4, 0.25, 19.4, '#4a4c4e');
  b.blok(39, 4.1, -45, 36.4, 0.16, 3.4, '#ece9df');
  for (let i = 0; i < 4; i++) b.blok(28 + i * 7, 4.2, -36, 1.2, 0.6, 1.2, '#eceae2');
  b.blok(66.85, 3.75, -47.3, 13.4, 7.5, 0.3, 'baksteen', true);
  for (const x of [60.3, 73.4]) b.blok(x, 5.6, -36, 0.3, 3.8, 22.6, 'baksteen');
  b.blok(66.85, 5.6, -24.7, 13.4, 3.8, 0.3, 'baksteen');
  zadeldak(draai(b, 66.85, -36, KWART), 7.5, 22.8, 13.4, 3.1);
  b.blok(60, -0.1, -51, 84, 0.06, 7, '#4c6a72');
}

export function buitenkant(b: Bouw) {
  entree(b);
  voorbouw(b);
  betonbouw(b);
  schuineVleugel(b);
  achterbouw(b);
}
