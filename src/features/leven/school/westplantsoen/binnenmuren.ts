import type { Bouw } from '@/lib/3d/school/bouw';
import { groen } from '@/lib/3d/school/meubels';
import { muur, vloer, WIT, type Deur } from '@/lib/3d/school/muren';

const ORANJE = '#cf7a35';
const GRIJS = '#8d9297';
const [BLAUW, RODE, GELE, DONKER] = ['#2c2b69', '#9c2530', '#dca11f', '#3a4147'];

/** Dichte deuren langs een gang, om de zoveel meter. */
const dicht = (van: number, tot: number, om: number, kleur = BLAUW): Deur[] =>
  Array.from({ length: Math.floor((tot - van) / om) + 1 }, (_, i) => ({ op: van + i * om, dicht: true, kleur, breed: 1.1 }));

function oudeVleugels(b: Bouw) {
  vloer(b, 0, 0, 19, -9.2, ORANJE);
  vloer(b, 8.5, -9.2, 11.5, -46.4, ORANJE);
  vloer(b, 0, -9.2, 8.5, -18, '#d9953c');
  muur(b, 0.1, -9.2, 8.5, -9.2);
  muur(b, 11.5, -9.2, 19, -9.2);
  muur(b, 19, -0.2, 19, -5.9);
  muur(b, 0.2, -0.3, 0.2, -18);
  muur(b, 8.5, -9.2, 8.5, -46.4, { deuren: [{ op: -10.4, naam: 'Leslokaal', kleur: RODE }, ...dicht(-44, -21, 7)] });
  muur(b, 11.5, -9.2, 11.5, -46.4, { deuren: dicht(-44, -13, 7) });
  muur(b, 0.1, -18, 8.5, -18);
  for (let i = 0; i < 3; i++) for (const z of [-10.9, -13.5, -16.1]) b.blok(0.3, 1.95, z, 0.04, 2.1, 1.7, i ? '#dbe9ee' : WIT);
}

function noordkant(b: Bouw) {
  vloer(b, 19, -5.9, 73.7, -9.2, ORANJE);
  muur(b, 19, -5.9, 95.9, -5.9, { deuren: [
    { op: 22.8, breed: 2.2, naam: 'Kapel', kleur: DONKER }, { op: 30, naam: 'Talen', kleur: RODE }, { op: 39, dicht: true, kleur: RODE },
    { op: 45.3, dicht: true, breed: 2 }, { op: 58.4, breed: 2.4, naam: 'Medewerkers', kleur: WIT }, { op: 71.6, dicht: true, breed: 2 },
    { op: 75.5, naam: 'Lab', kleur: GELE }, { op: 83, naam: 'Robotica', kleur: GELE }, { op: 91, dicht: true, kleur: GELE },
  ] });
  muur(b, 73.7, -5.9, 95.9, -5.9, { deuren: [{ op: 75.5 }, { op: 83 }], plint: false, dik: 0.02 });
  for (const x of [21.1, 24.5, 27.9, 36.3, 43.3, 47.4, 69.5, 73.7]) muur(b, x, -0.1, x, -5.9);
  for (const x of [80.6, 88.8, 95.9]) muur(b, x, 1.7, x, -5.9);
  vloer(b, 27.9, -0.1, 36.3, -5.9, '#d9953c');
  vloer(b, 47.4, -0.1, 69.5, -5.9, '#77756f');
  vloer(b, 73.7, 1.7, 80.6, -5.9, '#d2b7a3');
  vloer(b, 80.6, 1.7, 88.8, -5.9, '#d9953c');
  vloer(b, 21.1, 0.2, 24.5, -5.9, GRIJS);
  // Van binnen zie je door de ramen het groen van het park.
  for (const [van, tot, z] of [[28.5, 35.8, -0.19], [48, 69, -0.19], [74.3, 80.2, 1.61], [81.2, 88.4, 1.61]] as const) {
    for (const [y, hoog] of [[0.45, 0.9], [3.2, 0.4]] as const) b.blok((van + tot) / 2, y, z, tot - van + 1.1, hoog, 0.05, 'stuc' + WIT);
    b.blok((van + tot) / 2, 1.95, z, tot - van + 1.1, 2.1, 0.03, 'stuc' + WIT);
    b.blok((van + tot) / 2, 1.95, z - 0.02, tot - van, 2.1, 0.03, '#cfe3d3');
    for (let x = van; x <= tot + 0.01; x += (tot - van) / Math.round((tot - van) / 1.4)) b.blok(x, 1.95, z - 0.03, 0.08, 2.2, 0.05, WIT);
    for (const y of [0.9, 2.3, 3]) b.blok((van + tot) / 2, y, z - 0.03, tot - van, 0.07, 0.05, WIT);
  }
}

function midden(b: Bouw) {
  muur(b, 19, -9.2, 47.4, -9.2, { glas: true });
  vloer(b, 47.4, -9.2, 73.7, -24.4, '#a8442b');
  muur(b, 47.4, -9.2, 47.4, -24.4, { glas: true });
  muur(b, 47.4, -24.4, 60.3, -24.4, { deuren: [{ op: 58.65, breed: 2.4, kleur: DONKER, naam: 'Aula · Bibliotheek' }] });
  muur(b, 60.3, -24.4, 73.7, -24.4, { deuren: [{ op: 63.4, breed: 2.6, kleur: DONKER, naam: 'Aula' }] });
  muur(b, 73.7, -9.2, 73.7, -24.4, { deuren: [{ op: -13.5, breed: 3, kleur: DONKER, naam: 'Plantenhal' }] });
  vloer(b, 57, -24.4, 60.3, -46, ORANJE);
  muur(b, 57, -24.4, 57, -46, { deuren: [{ op: -30, breed: 1.8, naam: 'Bibliotheek', kleur: DONKER }] });
  muur(b, 60.3, -24.4, 60.3, -47.2, { deuren: [{ op: -34, breed: 2.4, naam: 'Aula', kleur: DONKER }, { op: -44, dicht: true }] });
  muur(b, 57, -46, 60.3, -46, { glas: true });
  // Binnentuin achter het glas.
  b.blok(33.2, -0.03, -18, 28, 0.06, 17.4, 'tegel');
  for (const [x, z] of [[26, -14], [34, -21], [41, -13], [30, -24], [44, -23]] as const) {
    b.blok(x, 0.02, z, 3.6, 0.06, 2.6, 'gras');
    for (let i = 0; i < 6; i++) groen(b, x + (i % 3 - 1) * 0.95, 0, z + (i > 2 ? 0.5 : -0.5), i);
  }
  for (const [x, z] of [[37, -17.5], [23, -20]] as const) b.boom(x, z, true);
}

/** Om de hoge hallen heen lopen op de verdieping galerijen met blauwe en rode deuren. */
function westkant(b: Bouw) {
  vloer(b, 73.7, -5.9, 99.9, -22.3, GRIJS, 0, 11);
  muur(b, 73.7, -22.3, 99.9, -22.3, { deuren: [
    { op: 76, naam: 'Muziek', kleur: RODE }, { op: 84.7, breed: 1.8, naam: 'Halve maan', kleur: DONKER }, { op: 92.3, dicht: true },
  ] });
  for (const x of [73.7, 80.6, 88.8, 95.9]) muur(b, x, -22.3, x, -31);
  vloer(b, 73.7, -22.3, 80.6, -31, '#81736d');
  vloer(b, 80.6, -22.3, 88.8, -31, '#9b958a');
  muur(b, 99.9, 0, 99.9, -31, { deuren: [{ op: -7.5, dicht: true, breed: 2 }] });
  muur(b, 95.9, -31, 99.9, -31);
  muur(b, 95.9, -5.9, 99.9, -5.9);
  for (const [z, kant] of [[-5.9, -1], [-22.3, 1]] as const) {
    for (const y of [3.6, 7.2]) {
      b.blok(86.8, y + 1.8, z, 26.2, 3.6, 0.2, 'stuc' + WIT);
      for (let x = 76; x < 99; x += 3) {
        b.blok(x, y + 1.25, z + kant * 0.12, 1.1, 2.3, 0.06, x % 2 ? RODE : BLAUW);
        b.blok(x + 1.5, y + 1.7, z + kant * 0.12, 1.5, 1.5, 0.05, '#39405f');
      }
    }
  }
  for (const [x, kant] of [[73.7, 1], [99.9, -1]] as const) {
    b.blok(x, 7.2, -14.1, 0.2, 7.2, 16.4, 'stuc' + WIT);
    for (let z = -20; z < -8; z += 1.6) b.blok(x + kant * 0.12, 5.4, z, 0.05, 1.5, 1.4, '#39405f');
  }
}

export function binnenmuren(b: Bouw) {
  oudeVleugels(b);
  noordkant(b);
  midden(b);
  westkant(b);
}
