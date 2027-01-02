import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { bank, computer, ROOD, rondeTafel, schoolbord, stoel } from '@/lib/3d/school/meubels';
import { beker, brander, flessen, microscoop, reageerbuizen } from './glaswerk';
import { KOZIJN, STAAL, WIT } from '@/lib/3d/school/muren';

const BLAUW = '#204a88';
/** Langs de gang blijft altijd zo'n breed pad vrij. */
const PAD = 1.9;

/** Lokaal met het bord links en de deur aan de kant van -z. */
function klas(b: Bouw, breed: number, diep: number, regel: string) {
  schoolbord(b, 0.1, 0.4, regel);
  b.blok(1.2, 0.74, diep / 2 - 1.1, 0.7, 0.05, 1.5, 'hout', true);
  b.blok(1.2, 0.37, diep / 2 - 1.1, 0.6, 0.7, 1.3, STAAL);
  computer(b, 1.15, diep / 2 - 1.1, Math.PI);
  let nummer = 0;
  for (let x = 2.7; x < breed - 0.9; x += 1.5) {
    for (let z = -diep / 2 + PAD + 0.72; z < diep / 2 - 0.7; z += 1.75) bank(b, x, z, nummer++ % 3 === 0);
  }
}

function talen(b: Bouw) {
  klas(b, 8.4, 5.9, 'Welke taal wil je spreken?');
  const wand = 8.3;
  for (const [z, kleur] of [[-1.4, '#8cc4dc'], [0.4, '#e5d9a8'], [1.8, '#c8d8b0']] as const) {
    b.blok(wand, 1.8, z, 0.03, 1.1, 0.8, kleur);
    b.blok(wand - 0.02, 1.85, z, 0.02, 0.6, 0.35, '#d99a5a', false, 0, 0);
  }
  b.blok(4.2, 2.95, 0.5, 0.9, 0.05, 0.9, '#e2502c');
}

function zuurkast(b: Bouw, x: number, z: number) {
  b.blok(x, 0.45, z, 2.2, 0.9, 0.75, WIT, true);
  b.blok(x, 0.93, z, 2.3, 0.08, 0.8, ROOD);
  b.blok(x, 1.75, z + 0.2, 2.2, 1.5, 0.4, 'glas');
  for (const kant of [-1, 0, 1]) b.blok(x + kant * 1.08, 1.75, z, 0.07, 1.6, 0.75, KOZIJN);
}

function lab(b: Bouw) {
  for (const z of [-0.6, 1.5]) {
    b.blok(3.6, 0.45, z, 4.2, 0.9, 1, WIT, true);
    b.blok(3.6, 0.82, z, 4.25, 0.12, 1.05, ROOD);
    b.blok(3.6, 0.93, z, 4.3, 0.06, 1.1, '#fbfbf8');
    for (const x of [2.4, 4.8]) {
      b.vorm('microscoop', microscoop, x, 0.96, z);
      b.vorm('reageerbuizen', reageerbuizen, x + 0.8, 0.96, z);
      b.vorm('flessen', flessen, x - 0.5, 0.96, z + 0.25);
    }
    b.vorm('brander', brander, 3.6, 0.96, z - 0.2);
  }
  for (const x of [1.6, 4.4]) zuurkast(b, x, 3.3);
  // De steenrode muur, en bekerglazen met gekleurde vloeistof.
  b.blok(0.12, 1.7, 0, 0.04, 3.36, 7.4, '#a8391f');
  ['#e0a020', '#d4307a', '#dfe6e6'].forEach((kleur, i) => b.vorm('beker' + kleur, () => beker(kleur), 3.3 + i * 0.22, 0.96, -0.95));
  b.blok(0.35, 1.2, 1.6, 0.3, 0.06, 2.4, '#e2b21f');
  b.blok(6.7, 1.5, -2.6, 0.1, 0.5, 0.4, '#c8282c');
}

function printer(b: Bouw, x: number, z: number, draad: string) {
  b.blok(x, 0.94, z, 0.62, 0.14, 0.6, STAAL);
  for (const kant of [-0.28, 0.28]) b.blok(x + kant, 1.3, z, 0.05, 0.75, 0.05, '#1a1d22');
  b.blok(x, 1.68, z, 0.66, 0.08, 0.1, BLAUW);
  b.blok(x, 1.2, z, 0.6, 0.05, 0.05, '#9aa0a4');
  b.blok(x + 0.08, 1.15, z, 0.14, 0.16, 0.14, BLAUW);
  b.blok(x, 1.9, z, 0.1, 0.34, 0.34, draad);
}

function robot(b: Bouw, x: number, z: number) {
  b.blok(x, 0.24, z, 0.62, 0.16, 0.5, '#a9afb3');
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.blok(x + i * 0.27, 0.15, z + j * 0.3, 0.26, 0.26, 0.1, '#e3b92a', false, 0, 0.4);
  for (const kant of [-0.14, 0.14]) b.blok(x + kant, 0.56, z, 0.06, 0.6, 0.06, '#c3c8ca', false, 0, 0.35);
  b.blok(x - 0.18, 0.42, z, 0.24, 0.16, 0.34, BLAUW);
  b.blok(x + 0.1, 0.4, z + 0.16, 0.08, 0.2, 0.08, '#e46a24');
}

function robotica(b: Bouw) {
  b.blok(4, 0.8, 3.35, 7, 0.08, 0.8, WIT, true);
  for (const [x, draad] of [[2, '#2f78c8'], [3.6, '#d9d4c4'], [5.2, '#e8702a']] as const) printer(b, x, 3.35, draad);
  b.blok(0.12, 1.7, 1.4, 0.06, 1.7, 3, BLAUW);
  for (let i = 0; i < 9; i++) {
    b.blok(0.18, 1.9 - (i % 2) * 0.6, 0.2 + i * 0.3, 0.05, 0.4, 0.06, ['#c8963c', '#c8282c', '#2f7a4f', '#e3b92a'][i % 4]!);
  }
  // Het wedstrijdveld met de gele stangen.
  b.blok(4.2, 0.02, 0.5, 3.6, 0.04, 3, '#9ba2a5');
  for (const kant of [-1, 1]) {
    b.blok(4.2 + kant * 1.8, 0.2, 0.5, 0.05, 0.4, 3, 'glas', true);
    b.blok(4.2, 0.2, 0.5 + kant * 1.5, 3.6, 0.4, 0.05, 'glas', true);
    b.blok(4.2 + kant * 1.8, 0.41, 0.5, 0.07, 0.04, 3, STAAL);
    b.blok(4.2, 0.41, 0.5 + kant * 1.5, 3.6, 0.04, 0.07, STAAL);
    for (const z of [-0.5, 1.5]) b.blok(4.2 + kant * 0.8, 0.45, z, 0.06, 0.95, 0.06, '#d5d9da', false, 0, kant * 0.22);
  }
  for (const z of [-0.5, 1.5]) b.blok(4.2, 0.72, z, 1.7, 0.05, 0.05, '#f0b21e');
  robot(b, 4.1, 0.4);
  b.blok(7.2, 0.78, 0.6, 1, 0.07, 2, 'hout', true);
  robot(draai(b, 0, 0, 0, 0.68), 7.2, 0.9);
  computer(b, 7.2, -0.1);
}

function muziek(b: Bouw) {
  schoolbord(b, 0.1, -0.4, 'Vier tellen in een maat');
  for (let i = 0; i < 3; i++) b.blok(4, 0.12 + i * 0.12, 3.4 - (2 - i) * 0.45 + 0.1, 5.6, 0.24 + i * 0.24, 1.4 - i * 0.2 + 0.2,
    '#c8382a', true);
  b.blok(2.6, 1.1, 3.7, 1.5, 0.35, 1, '#101216');
  b.blok(2.6, 1.25, 3.1, 1.3, 0.05, 0.2, WIT);
  for (const [x, y] of [[4.6, 0.95], [5.2, 1.05], [5.8, 0.95]] as const) b.blok(x, y, 3.7, 0.42, 0.34, 0.42, '#d8cba0');
  for (const x of [4.5, 5.9]) b.blok(x, 1.6, 3.8, 0.5, 0.03, 0.5, '#c99a35', false, 0, 0.16);
  for (const x of [2.8, 4.3, 5.8]) for (const z of [-1.4, 0.4]) {
    b.blok(x, 0.78, z, 0.4, 0.1, 1.2, '#20232a', true);
    b.blok(x + 0.06, 0.84, z, 0.22, 0.02, 1.1, WIT);
    b.blok(x - 0.02, 0.855, z, 0.11, 0.02, 1, '#20232a');
    for (const kant of [-0.4, 0.4]) b.blok(x, 0.37, z + kant, 0.05, 0.74, 0.05, STAAL);
    stoel(b, x + 0.55, z, 0, '#33373d', STAAL);
  }
}

/** Het ronde lokaal aan de achterkant, met ramen rondom. */
function halveMaan(b: Bouw) {
  const [x, z, straal] = [84.7, -31, 4.1];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i + 0.5) / n;
    const [px, pz] = [x - Math.cos(a) * straal, z - Math.sin(a) * straal];
    const wand = draai(b, px, pz, Math.PI / 2 + a);
    const breed = Math.PI * straal / n + 0.12;
    wand.blok(0, 0.45, 0, breed, 0.9, 0.2, WIT, true);
    wand.blok(0, 1.95, 0, breed, 2.1, 0.05, 'glas', true);
    wand.blok(0, 3.25, 0, breed, 0.5, 0.2, WIT);
    wand.blok(-breed / 2, 1.9, 0, 0.1, 3, 0.18, WIT);
    b.blok(x, -0.02, z, straal * 2, 0.03, 1.4, '#9b958a', false, a);
  }
  for (let i = 0; i < 6; i++) b.blok(x, 3.5, z, straal * 2.1, 0.14, 2.2, '#f1ede4', false, i * Math.PI / 6);
  for (const [tx, tz] of [[82.4, -28], [87, -28], [83, -32.4], [86.4, -32.4]] as const) rondeTafel(b, tx, tz, WIT, ['#9c2530', '#8fb848']);
}

export function lokalen(b: Bouw) {
  klas(draai(b, 4.25, -18, -Math.PI / 2), 8.8, 8.5, 'Delft  •  1 : 10.000');
  talen(draai(b, 27.9, -2.95));
  lab(draai(b, 73.7, -2.05));
  robotica(draai(b, 80.6, -2.05));
  muziek(draai(b, 80.6, -26.65, Math.PI));
  halveMaan(b);
}
