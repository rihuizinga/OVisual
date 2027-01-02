import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { boekenkast, computer, plant, rond, rondeTafel, stoel } from '@/lib/3d/school/meubels';
import { muur, STAAL, vloer, WIT } from '@/lib/3d/school/muren';

const FEL = ['#d3302f', '#8fc43c', '#ea7a2b', '#33373d'];

/** Witte tribune om op te lezen, in drie treden. */
function tribune(b: Bouw, x: number, z: number) {
  for (let i = 0; i < 3; i++) {
    b.blok(x, 0.22 + i * 0.22, z - i * 0.75, 5, 0.44 + i * 0.44, 0.75, WIT, true);
    b.blok(x, 0.45 + i * 0.44, z - i * 0.75, 5.04, 0.03, 0.78, '#c9a06a');
  }
}

/** Huisje van dikke balken waarin je kunt zitten. */
function huisje(b: Bouw, x: number, z: number) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.blok(x + i * 1.4, 1.2, z + j, 0.2, 2.4, 0.2, 'hout', true);
  for (const j of [-1, 1]) b.blok(x, 2.4, z + j, 3, 0.2, 0.2, 'hout');
  for (const i of [-1, 1]) b.blok(x + i * 1.4, 2.4, z, 0.2, 0.2, 2, 'hout');
  b.blok(x, 0.45, z - 0.85, 2.6, 0.9, 0.12, 'hout');
  b.blok(x, 0.42, z - 0.5, 2.6, 0.08, 0.6, 'hout', true);
}

function balie(b: Bouw, x: number, z: number) {
  b.blok(x, 0.5, z, 0.8, 1, 3, WIT, true);
  b.blok(x, 1.02, z, 0.9, 0.05, 3.1, '#c9a06a');
  b.tekst(x + 0.42, 0.62, z, 1.9, 0.34, 'Bibliotheek', '#0a6b77', WIT, Math.PI / 2);
  computer(draai(b, 0, 0, 0, 0.28), x, z + 0.6);
  for (let i = 0; i < 6; i++) b.blok(x, 1.1, z - 1.2 + i * 0.18, 0.24, 0.16, 0.06, FEL[i % 4]!);
}

export function bibliotheek(b: Bouw) {
  vloer(b, 21, -27, 57, -46, '#b4c63f');
  muur(b, 21, -27, 57, -27, { glas: true });
  muur(b, 26.6, -27, 26.6, -46, { glas: true });
  muur(b, 27, -45.8, 57, -45.8, { plint: false });
  for (let x = 28; x < 56; x += 1.9) b.blok(x, 1.9, -45.68, 1.5, 2.1, 0.04, '#cfe3d3');
  rond(b, 41, 0.008, -36.5, 3.2, 0.016, '#6d83b8', false);
  rond(b, 41, 0.02, -36.5, 1.5, 0.02, '#8d9fca', false);
  for (const a of [0, 1.25, 2.5, 3.77, 5.02]) stoel(b, 41 + Math.cos(a) * 2, -36.5 - Math.sin(a) * 2, a,
    FEL[Math.round(a) % 4]!, '#9da1a4');
  // Zwarte kast met boeken voor de glazen wand.
  boekenkast(draai(b, 27.1, -36.5, Math.PI / 2), 0, 0, 14, 3, STAAL);
  for (const [x, z, lang, ry] of [[49, -33.4, 5, 0], [49, -33.8, 5, Math.PI], [49, -39, 5, 0], [49, -39.4, 5, Math.PI], [34,
    -44, 6, 0]] as const) {
    boekenkast(draai(b, x, z, ry), 0, 0, lang, 3);
  }
  for (const x of [47.6, 50]) plant(b, x, 1.28, -33.6, 0.9, WIT);
  tribune(b, 35, -32.4);
  huisje(b, 50, -43.6);
  balie(b, 53, -40);
  for (const [x, z] of [[30.4, -29.6], [45, -29.4], [50, -29.6], [30.6, -40.6], [40.6, -42.6], [45,
    -43]] as const) rondeTafel(b, x, z, WIT, FEL);
  b.blok(45, 0.95, -29.4, 0.24, 0.24, 0.24, '#3f8fb5', false, 0.6, 0.6);
  for (const x of [32, 41, 50]) b.blok(x, 1.7, -27.9, 0.34, 3.4, 0.34, STAAL, true);
}
