import { stang, type Vorm } from '@/lib/3d/station/basis/vormen';
import type { Bouw } from '@/lib/3d/school/bouw';
import { rond, stoel } from '@/lib/3d/school/meubels';
import { STAAL, vloer, WIT } from '@/lib/3d/school/muren';

const SPANT = 'hout#d08a5c';
const FEL = ['#d4562e', '#2b2e33', '#d9a62c', '#c93030'];

/** Twee lange rijen tafels, met stoelen in zwart, oranje, geel en rood. */
function tafels(b: Bouw) {
  for (const x of [67, 71]) {
    b.blok(x, 0.74, -36.4, 0.9, 0.06, 8, WIT, true);
    for (let i = 0; i < 9; i++) {
      const z = -32.8 - i * 0.9;
      for (const kant of [-1, 1]) stoel(b, x + kant * 0.75, z, kant > 0 ? 0 : Math.PI, FEL[(i + kant + 1) % 4]!, '#9da1a4');
      if (i % 3 === 1) b.blok(x, 0.85, z, 0.34, 0.16, 0.46, '#1d2025');
    }
  }
}

const ZWART = '#22262a';

/** Zwart hek met spijlen, langs x of langs z. */
function hek(b: Bouw, x1: number, z1: number, x2: number, z2: number) {
  const langsX = z1 === z2;
  const lang = Math.abs(langsX ? x2 - x1 : z2 - z1);
  const [x, z] = [(x1 + x2) / 2, (z1 + z2) / 2];
  for (const [y, dik] of [[4.72, 0.06], [3.82, 0.04]] as const) b.blok(x, y, z, langsX ? lang : dik, dik, langsX ? dik : lang, ZWART);
  const n = Math.round(lang / 0.22);
  for (let i = 0; i <= n; i++) {
    const op = (i / n - 0.5) * lang;
    const paal = i % 8 === 0 ? 0.07 : 0.025;
    b.blok(langsX ? x + op : x, 4.2, langsX ? z : z + op, paal, 1.05, paal, ZWART);
  }
}

/**
 * Het balkon ligt in een L: boven de ingang over de hele breedte, en langs de gangkant tot vlak voor het podium. Zo staat het op de
 * tekeningen van de verbouwing en op de foto's.
 */
function balkon(b: Bouw) {
  b.blok(66.85, 3.55, -27.4, 12.8, 0.3, 5.3, '#3f464c');
  b.blok(62.6, 3.55, -36.5, 4.3, 0.3, 12.9, '#3f464c');
  b.blok(66.85, 3.71, -27.4, 12.7, 0.02, 5.2, '#4d79b0');
  b.blok(62.6, 3.71, -36.5, 4.2, 0.02, 12.8, '#4d79b0');
  b.blok(69, 3.3, -30.05, 8.4, 0.6, 0.1, 'hout');
  b.blok(64.78, 3.3, -36.5, 0.1, 0.6, 12.9, 'hout');
  hek(b, 64.8, -30.05, 73.2, -30.05);
  hek(b, 64.8, -30.05, 64.8, -42.9);
  hek(b, 60.6, -42.9, 64.8, -42.9);
  for (const z of [-30, -36.4, -42.7]) b.blok(64.6, 1.7, z, 0.13, 3.4, 0.13, ZWART, true);
  b.blok(70.4, 1.7, -29.9, 0.13, 3.4, 0.13, ZWART, true);
  for (const x of [62.6, 66.6, 70.6]) for (const z of [-26.3, -28.9]) b.blok(x, 3.38, z, 1.1, 0.04, 0.5, 'licht');
  for (const z of [-32, -35.5, -39]) b.blok(62.6, 3.38, z, 1.1, 0.04, 0.5, 'licht');
  for (const z of [-32.6, -36.4, -40.2]) {
    b.blok(62.2, 4.72, z, 2.6, 0.06, 0.9, WIT);
    for (const x of [61.4, 62.2, 63]) for (const kant of [-0.75, 0.75]) b.blok(x, 4.2, z + kant, 0.36, 0.9, 0.36,
      x === 62.2 ? '#dd6f2a' : '#c93030');
  }
  for (const x of [66.5, 69, 71.5]) rond(b, x, 4.46, -27.4, 0.6, 0.05, WIT, false);
  // De stalen trap naar boven; het balkon zelf is nog niet te betreden.
  for (let i = 0; i < 14; i++) b.blok(61.3, 0.24 + i * 0.25, -39.6 + i * 0.3, 1, 0.05, 0.3, '#8f9497', i < 7);
  for (const x of [60.8, 61.8]) b.blok(x, 2.7, -37.5, 5.3, 0.06, 0.05, ZWART, false, -Math.PI / 2, 0.69);
}

/** De kantine zit onder het balkon in een wand van hout, naast de dubbele deuren naar de hal. */
function kantine(b: Bouw) {
  b.blok(69.2, 0.5, -26.6, 5.2, 1, 0.7, 'hout', true);
  b.blok(69.2, 1.04, -26.6, 5.4, 0.1, 0.95, '#3d3a30');
  b.blok(70.9, 1.4, -26.5, 1.6, 0.66, 0.6, 'glas');
  for (let i = 0; i < 6; i++) b.blok(70.3 + i * 0.24, 1.17, -26.5, 0.18, 0.12, 0.28, '#d2a04c');
  b.blok(68.2, 1.3, -26.6, 0.4, 0.34, 0.08, '#15171a');
  b.blok(67.2, 1.2, -26.6, 0.4, 0.14, 0.3, '#b98d4a');
  for (const [van, tot] of [[65.1, 66.4], [72, 73]] as const) b.blok((van + tot) / 2, 1.7, -25.2, tot - van, 3.3, 0.1, 'hout', true);
  b.blok(69.2, 3.05, -25.2, 5.6, 0.6, 0.1, 'hout');
  b.blok(69.2, 1.4, -24.9, 5.6, 2.7, 0.05, 'stuc#efeadb');
  for (const y of [1.5, 2]) b.blok(69, y, -25.05, 3.4, 0.05, 0.3, 'hout');
  for (let i = 0; i < 8; i++) b.blok(67.6 + i * 0.4, 1.64, -25.05, 0.14, 0.24, 0.14, ['#2f6fb0', '#d9a02c', '#c83a3a'][i % 3]!);
  b.tekst(69.2, 3.05, -25.27, 4, 0.36, 'Broodjes  •  Fruit  •  Sap', WIT, '#3a4147', Math.PI);
  b.tekst(69.2, 0.6, -26.97, 1.8, 0.34, 'Kantine', WIT, '#3d3a30', Math.PI);
}

/** Hoge ramen in twee rijen boven elkaar, in de kopgevel en aan de westkant. */
function ramen(b: Bouw) {
  const raam = (x: number, y: number, z: number, langsX: boolean) => {
    b.blok(x, y, z, langsX ? 1.8 : 0.05, 2.3, langsX ? 0.05 : 1.8, WIT);
    for (const kant of [-0.44, 0.44]) b.blok(x + (langsX ? kant : -0.03), y, z + (langsX ? 0.03 : kant), langsX ? 0.76 : 0.03,
      2.1, langsX ? 0.03 : 0.76, '#cfe0e6');
  };
  for (const y of [2.35, 5.3]) {
    for (const x of [63.2, 66.2, 69, 71.8]) if (y < 3 || x < 64 || x > 71) raam(x, y, -46.9, true);
    for (const z of [-33, -36.4, -39.8, -43.6]) raam(73.05, y, z, false);
  }
}

/** Glimmende ronde luchtbuis met naden. */
const luchtbuis = (): Vorm[] => [
  stang([0, 0, -9.5], [0, 0, 9.5], 0.21, { kleur: '#b9bec2', ruw: 0.35, metaal: 0.8 }, 20),
  ...Array.from({ length: 14 }, (_, i) => stang([0, 0, -9 + i * 1.38], [0, 0, -8.95 + i * 1.38], 0.222, { kleur: '#9ea4a8', ruw: 0.4,
    metaal: 0.8 }, 20)),
];

/** Licht plafond onder het dak, luchtbuizen, het grote scherm en de luidsprekers. */
function techniek(b: Bouw) {
  for (const kant of [-1, 1]) b.blok(66.85 + kant * 3.25, 8.83, -36, 7.1, 0.05, 22.4, 'stuc#efe6d2', false, 0, -kant * 0.434);
  for (const x of [64.4, 69.4]) b.vorm('luchtbuis', luchtbuis, x, 7.65, -35);
  for (const x of [64.4, 69.4]) for (const z of [-30, -34, -38, -42]) b.blok(x, 7.35, z, 0.3, 0.3, 0.3, '#c9cdce');
  b.blok(67.6, 4.6, -46.7, 5, 2.9, 0.06, '#fbfbf7');
  b.blok(67.6, 6.1, -46.7, 5.2, 0.16, 0.16, STAAL);
  b.blok(67.6, 6.1, -39.5, 0.6, 0.24, 0.5, WIT);
  for (const z of [-34.7, -41.6]) b.blok(72.8, 4, z, 0.4, 0.8, 0.5, '#17191c', false, 0.3);
  b.blok(60.8, 2.7, -43.8, 0.4, 0.8, 0.5, '#17191c');
}

export function aula(b: Bouw) {
  vloer(b, 60.4, -24.6, 73.3, -47.2, '#9a9a3a', 0, 10.8);
  b.blok(73.2, 1.9, -36, 0.06, 3.8, 22.4, 'stuc#efeadb', true);
  b.blok(66.8, 5.6, -24.9, 13, 3.8, 0.06, 'stuc#efeadb');
  b.blok(66.8, 3.7, -47, 13, 7.4, 0.06, 'stuc#efeadb', true);
  for (const x of [60.5, 73.2]) b.blok(x, 5.6, -36, 0.06, 3.8, 22.4, 'stuc#efeadb');
  // Het podium loopt over de hele breedte, met losse treden ervoor.
  b.blok(66.85, 0.2, -45.2, 12.6, 0.4, 3.4, 'hout', true);
  for (const x of [62.6, 67, 71.4]) b.blok(x, 0.1, -43.2, 2.6, 0.2, 0.7, 'hout', true);
  for (const z of [-28, -32, -36, -40, -44]) {
    b.blok(66.85, 7.3, z, 13, 0.24, 0.2, SPANT);
    for (const kant of [-1, 1]) {
      b.blok(66.85 + kant * 3.3, 8.75, z, 7.2, 0.22, 0.2, SPANT, false, 0, -kant * 0.43);
      b.blok(66.85 + kant * 1.5, 8.2, z, 2.9, 0.16, 0.16, SPANT, false, 0, kant * 0.7);
      b.blok(66.85 + kant * 3, 8, z, 0.16, 1.5, 0.16, SPANT);
    }
    b.blok(66.85, 8.8, z, 0.2, 2.9, 0.2, SPANT);
  }
  for (const y of [6.3, 6.8]) b.blok(69, y, -41, 8, 0.06, 0.06, STAAL);
  for (let i = 0; i < 16; i++) b.blok(65 + i * 0.5, 6.55, -41, 0.04, 0.64, 0.04, STAAL, false, 0, i % 2 ? 0.7 : -0.7);
  for (let i = 0; i < 5; i++) b.blok(66 + i * 1.5, 6, -41, 0.24, 0.4, 0.24, '#1b1d20');
  for (const x of [67.5, 71]) for (const z of [-33, -37]) b.blok(x, 7.1, z, 0.9, 0.06, 0.5, 'licht');
  techniek(b);
  ramen(b);
  tafels(b);
  balkon(b);
  kantine(b);
}
