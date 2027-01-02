import { buis, doos, type Verf } from '@/lib/3d/station/basis/vormen';
import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { rond, stoel } from '@/lib/3d/school/meubels';
import { gevel, muur, STAAL, vloer, WIT } from '@/lib/3d/school/muren';

/** De kapel staat een paar graden gedraaid ten opzichte van de school, net als op de kaart. */
const HOEK = 0.2027;
const DONKER = '#4b2c1a';
const PIJP: Verf = { kleur: '#a8adaf', ruw: 0.28, metaal: 0.9 };

function kerkbank(b: Bouw, x: number, z: number, lang: number) {
  b.blok(x, 0.44, z, 0.42, 0.06, lang, 'hout', true);
  b.blok(x + 0.24, 0.55, z, 0.07, 1.05, lang, 'hout#8a5a3c');
  b.blok(x + 0.34, 0.86, z, 0.2, 0.04, lang, 'hout');
  for (const kant of [-1, 1]) b.blok(x, 0.45, z + kant * lang / 2, 0.55, 0.9, 0.08, 'hout#8a5a3c');
}

/** Het verhoogde altaar van steen, met het kruis op de muur erachter. */
function altaar(b: Bouw) {
  for (let i = 0; i < 2; i++) b.blok(2.6 - i * 0.3, 0.1 + i * 0.1, 11.5, 5 - i * 0.7, 0.2 + i * 0.2, 11 - i * 1.4, 'leisteen', true);
  b.blok(2.6, 0.85, 11.5, 0.9, 0.9, 2, '#85837c', true);
  b.blok(2.6, 1.36, 11.5, 1.2, 0.14, 2.9, '#b5b0a4');
  for (const z of [10.5, 10.9, 12.5]) {
    b.blok(2.6, 1.55, z, 0.05, 0.26, 0.05, WIT);
    b.blok(2.6, 1.72, z, 0.03, 0.07, 0.03, 'licht');
  }
  b.blok(0.35, 3.4, 11.5, 0.08, 1.9, 0.14, DONKER);
  b.blok(0.35, 3.75, 11.5, 0.08, 0.14, 1.2, DONKER);
}

/** Orgel met pijpen aan de zijkant, op een lage houten kast. */
function orgel(b: Bouw) {
  b.blok(9.5, 0.8, 22.1, 5, 1.6, 0.9, 'hout#8a5a3c', true);
  for (let i = 0; i < 26; i++) {
    const hoog = 1 + Math.abs(Math.sin(i * 0.36)) * 1.7;
    b.vorm('pijp' + hoog.toFixed(1), () => [buis(0.065, hoog, [0, 0.16, 0], PIJP, 12), buis(0.02, 0.16, [0, 0, 0], PIJP, 10, 0.065),
      doos([0.07, 0.03, 0.02], [0, 0.26, 0.06], { kleur: '#1c1d1f' })],
      7.2 + i * 0.18, 1.6, 22.1, Math.PI);
  }
}

/** Het schoolorkest oefent hier: rode stoelen in een boog, lessenaars en de piano op wielen. */
function orkest(b: Bouw) {
  for (let i = 0; i < 9; i++) {
    const hoek = -1.15 + i * 0.29;
    const [x, z] = [6.6 + Math.cos(hoek) * 2.5, 11.5 + Math.sin(hoek) * 4.6];
    if (Math.abs(z - 11.5) < 1) continue;
    stoel(b, x, z, -hoek, '#b3262c', '#241a18');
    b.blok(x - 0.65, 0.6, z, 0.03, 1.1, 0.03, STAAL);
    b.blok(x - 0.65, 1.16, z, 0.05, 0.3, 0.42, '#1c1f22', false, 0, 0.3);
  }
  b.blok(8.6, 0.66, 4.6, 0.7, 1.3, 1.5, '#7a3f22', true, 0.4);
  b.blok(8.95, 0.78, 4.45, 0.3, 0.07, 1.3, WIT, false, 0.4);
}

/** Zes lampen aan een zeshoek van dunne stangen. */
function kroon(b: Bouw, x: number, z: number) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const [px, pz] = [x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5];
    rond(b, px, 4.85, pz, 0.1, 0.42, 'licht', false);
    b.blok(x + Math.cos(a + Math.PI / 6) * 1.3, 5.1, z + Math.sin(a + Math.PI / 6) * 1.3, 0.05, 0.05, 1.5, '#c8cbca', false,
      -a - Math.PI / 6);
    if (i % 2) b.blok(px, 6.3, pz, 0.02, 2.4, 0.02, STAAL);
  }
}

/** Om het hoge midden loopt een lagere rand op ronde zuilen; daarboven zitten smalle ramen rondom. */
const [VAN_A, TOT_A, VAN_D, TOT_D] = [5.4, 20.6, 4.4, 18.6];
const ZUIL = '#d5d0c2';

function midden(b: Bouw) {
  const [a, d] = [(VAN_A + TOT_A) / 2, (VAN_D + TOT_D) / 2];
  for (const z of [VAN_D, TOT_D]) {
    b.blok(a, 4.75, z, TOT_A - VAN_A + 0.5, 0.5, 0.5, ZUIL);
    b.blok(a, 6.25, z, TOT_A - VAN_A + 0.3, 2.5, 0.3, 'baksteen');
    for (let x = VAN_A + 1.2; x < TOT_A; x += 2.15) b.blok(x, 6.5, z, 0.5, 1.3, 0.36, '#cfe4ec');
    for (const x of [VAN_A, 10.5, 15.6, TOT_A]) rond(b, x, 2.25, z, 0.3, 4.5, ZUIL);
  }
  for (const x of [VAN_A, TOT_A]) {
    b.blok(x, 4.75, d, 0.5, 0.5, TOT_D - VAN_D + 0.5, ZUIL);
    b.blok(x, 6.25, d, 0.3, 2.5, TOT_D - VAN_D, 'baksteen');
    for (let z = VAN_D + 1.3; z < TOT_D; z += 2.3) b.blok(x, 6.5, z, 0.36, 1.3, 0.5, '#cfe4ec');
  }
  for (const [x, z] of [[9.2, 8.2], [16.4, 8.2], [9.2, 14.8], [16.4, 14.8]] as const) kroon(b, x, z);
}

/** Een lage rand van plafond en dak, met het gat voor het hoge midden. */
function rand(b: Bouw, y: number, dik: number, kleur: string, over: number) {
  for (const [van, tot] of [[-over, VAN_D], [TOT_D, 23 + over]] as const) b.blok(12.95, y, (van + tot) / 2, 25.9 + over * 2,
    dik, tot - van, kleur);
  for (const [van, tot] of [[-over, VAN_A], [TOT_A, 25.9 + over]] as const) b.blok((van + tot) / 2, y, 11.5, tot - van, dik,
    TOT_D - VAN_D, kleur);
}

function dak(b: Bouw) {
  rand(b, 5.02, 0.08, '#d9c49c', 0);
  rand(b, 5.3, 0.3, STAAL, 0.2);
  b.blok(13, 7.5, 11.5, 15.2, 0.1, 14.2, '#e7ddc8');
  for (let i = 0; i < 14; i++) b.blok(13, 7.7 + i * 0.27, 11.5, 16 * (1 - i / 14), 0.28, 15 * (1 - i / 14), 'dakpan#4a4d50');
  b.blok(13, 11.8, 11.5, 0.4, 0.8, 0.4, WIT);
}

/** Het lage gebouw met drie verdiepingen ernaast, en de glazen gang waardoor je droog naar de kapel loopt. */
function gang(b: Bouw) {
  vloer(b, 25.9, 16.6, 50.6, 22, '#a7a39a', 3);
  for (const z of [16.6, 22]) muur(b, 26, z, 50.6, z, { glas: true, hoog: 3 });
  vloer(b, 50.6, -3.5, 61.7, 22, '#a7a39a');
  muur(b, 50.6, -3.4, 50.6, 22, { deuren: [{ op: 19.3, breed: 2.4, kleur: DONKER, naam: 'Kapel' }] });
  muur(b, 50.6, -3.5, 61.7, -3.5, { deuren: [{ op: 58.7, breed: 2.2, kleur: DONKER, naam: 'School' }] });
  muur(b, 54.8, 0, 54.8, 15.6, { deuren: [{ op: 4, dicht: true }, { op: 9, dicht: true }, { op: 14, dicht: true }] });
  muur(b, 50.7, 15.6, 54.8, 15.6);
  muur(b, 50.7, 0, 54.8, 0);
  gevel(draai(b, 50.4, 9.3, -Math.PI / 2), 12.4);
  gevel(draai(b, 50.4, 9.3, -Math.PI / 2), 25.2, { van: 3.6, lagen: 2 });
  gevel(draai(b, 61.9, 9.3, Math.PI / 2), 25.2);
  gevel(draai(b, 56.1, 22.2), 11.4);
  gevel(draai(b, 56.1, -3.7, Math.PI), 11.4, { van: 3.6, lagen: 2 });
  for (let i = 0; i < 8; i++) b.blok(56.1, 10.9 + i * 0.3, 9.3, 12 * (1 - i / 10), 0.3, 26 * (1 - i / 14), '#45484d');
}

export function kapel(b: Bouw) {
  const hier = draai(b, -34, 19.9, HOEK);
  vloer(hier, 0, 0, 25.9, 23, 'leisteen', 0, 7.5);
  const steen = { kleur: 'baksteen', hoog: 5.2, dik: 0.4, plint: false };
  for (const z of [0, 23]) muur(hier, 0, z, 25.9, z, steen);
  muur(hier, 0, 0, 0, 23, steen);
  muur(hier, 25.9, 0, 25.9, 23, { ...steen, deuren: [{ op: 19.3, breed: 2.4, kleur: DONKER, naam: 'Kapel' }] });
  for (const z of [0.24, 22.76]) for (const x of [4, 8.5, 13, 17.5, 22]) {
    if (z > 20 && x < 12 && x > 5) continue;
    hier.blok(x, 3.3, z, 1, 1, 0.06, DONKER);
    for (let i = 0; i < 9; i++) {
      const [op, hoog] = [x - 0.3 + (i % 3) * 0.3, 3 + Math.floor(i / 3) * 0.3];
      hier.blok(op, hoog, z + (z < 1 ? 0.04 : -0.04), 0.27, 0.27, 0.04, ['#8fc4a8', '#a9cfd6', '#d8d49a'][(i * 2 + Math.round(x)) % 3]!);
    }
  }
  for (let x = 12; x < 19.5; x += 1.5) for (const [z, lang] of [[7.4, 5], [15.6, 5]] as const) kerkbank(hier, x, z, lang);
  for (const x of [3, 8, 13, 18, 23]) for (const z of [2.2, 20.8]) rond(hier, x, 4.6, z, 0.09, 0.36, 'licht', false);
  altaar(hier);
  orgel(hier);
  orkest(hier);
  midden(hier);
  dak(hier);
  gang(hier);
  // Het stukje gang tussen de school en het gebouw van de kapel.
  vloer(b, 21.1, 0, 24.5, 5.4, '#a7a39a');
  for (const x of [21.1, 24.5]) muur(b, x, 0, x, x < 22 ? 5.1 : 4.4, { glas: true });
}
