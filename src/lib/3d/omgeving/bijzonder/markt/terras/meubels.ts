import * as THREE from 'three';
import {
  BLAD, CORTEN, DOEK_BLAUW, DOEK_GEEL, DOEK_WIT, DONKER_HOUT, HOUT, KRIJTBORD, LAMP, METAAL, RIET, SMEEDIJZER,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Plek3, Punt2, Verf } from '../vorm/typen';
import { blok, opPlek, plaatje, rechthoek, veelhoek, wand, zuil } from '../vorm/vormen';
import type { Luifel } from './maten';

/** Tafeltje met vier stoelen; alle sets met dezelfde stoelen delen één vorm. */
export function bouwSet(m: Metselaar, zet = stoel) {
  zuil(m, veelhoek(8, 0.4), 0.71, 0.75, HOUT);
  zuil(m, veelhoek(8, 0.4), 0.7, 0.71, SMEEDIJZER, { dek: null });
  zuil(m, veelhoek(4, 0.03), 0.03, 0.71, SMEEDIJZER, { dek: null });
  zuil(m, veelhoek(6, 0.24), 0, 0.03, SMEEDIJZER);
  for (const [graden, ver] of [[8, 0.72], [96, 0.66], [178, 0.74], [275, 0.68]] as const) {
    m.in(opPlek(0, 0, 0, graden), () => m.in(opPlek(0, 0, ver), () => zet(m)));
  }
}

/** Hetzelfde van een afstand: een blad op een poot, en van elke stoel de zitting en de rug. */
export function bouwSetVeraf(m: Metselaar) {
  m.vlak(veelhoek(6, 0.42).map(([x, z]): Plek3 => [x, 0.75, z]), HOUT);
  zuil(m, veelhoek(3, 0.05), 0, 0.75, SMEEDIJZER, { dek: null });
  for (const graden of [8, 96, 178, 275]) m.in(opPlek(0, 0, 0, graden), () => {
    m.vlak([[-0.21, 0.46, 0.92], [0.21, 0.46, 0.92], [0.21, 0.46, 0.5], [-0.21, 0.46, 0.5]], DONKER_HOUT);
    const rug: Plek3[] = [[-0.21, 0.42, 0.92], [0.21, 0.42, 0.92], [0.21, 0.84, 0.92], [-0.21, 0.84, 0.92]];
    m.vlak(rug, DONKER_HOUT);
    m.vlak(rug.reverse(), DONKER_HOUT);
    for (const x of [-0.19, 0.19]) plaatje(m, x, 0.02, 0, 0.42, 0.92, SMEEDIJZER);
  });
}

/** Stoel die naar het midden kijkt. */
function stoel(m: Metselaar) {
  blok(m, [-0.21, 0.43, -0.2], [0.21, 0.46, 0.2], DONKER_HOUT);
  for (const x of [-0.19, 0.19]) {
    zuil(m, veelhoek(4, 0.014, x, -0.17), 0, 0.43, SMEEDIJZER, { dek: null });
    zuil(m, veelhoek(4, 0.014, x, 0.19), 0, 0.86, SMEEDIJZER);
  }
  for (const y of [0.58, 0.74]) blok(m, [-0.2, y, 0.17], [0.2, y + 0.09, 0.2], DONKER_HOUT);
}

/** Rieten stoel met een ronde, dichte rug. */
export function rietstoel(m: Metselaar) {
  blok(m, [-0.24, 0.36, -0.22], [0.24, 0.46, 0.2], RIET);
  for (const x of [-0.2, 0.2]) for (const z of [-0.18, 0.17]) zuil(m, veelhoek(4, 0.018, x, z), 0, 0.36, DONKER_HOUT, { dek: null });
  const rug: Punt2[] = [[-0.27, -0.12], [-0.27, 0.1], [-0.16, 0.25], [0.16, 0.25], [0.27, 0.1], [0.27, -0.12]];
  rug.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = rug[i]!;
    // De leuning loopt van de armen omhoog naar achteren.
    const [ay, by] = [az, bz].map((z) => (z < 0 ? 0.62 : z < 0.2 ? 0.72 : 0.86)) as [number, number];
    const vlak: Plek3[] = [[ax, 0.4, az], [bx, 0.4, bz], [bx, by, bz], [ax, ay, az]];
    m.vlak(vlak, RIET);
    m.vlak(vlak.reverse(), RIET);
  });
}

/** Schuin doek boven de stoep, met een geschulpte rand en 's avonds lampjes eronder. */
export function bouwLuifel(m: Metselaar, { van, tot, diep, kleur }: Luifel) {
  const stof = kleur ? { blauw: DOEK_BLAUW, geel: DOEK_GEEL }[kleur] : DOEK_WIT;
  const [hoog, laag] = [3.15, 2.55];
  const doek: Plek3[] = [[van, laag, diep], [tot, laag, diep], [tot, hoog, 0.05], [van, hoog, 0.05]];
  m.vlak(doek, stof);
  m.vlak(doek.map(([x, y, z]): Plek3 => [x, y - 0.03, z]).reverse(), stof);
  m.laag('ver', () => {
    const rand: Plek3[] = [[van, laag - 0.24, diep], [tot, laag - 0.24, diep], [tot, laag, diep], [van, laag, diep]];
    m.vlak(rand, stof);
    m.vlak(rand.reverse(), stof);
  });
  m.laag('klein', () => bouwRand(m, van, tot, diep, laag, stof));
  for (const x of [van + 0.06, tot - 0.06]) blok(m, [x - 0.02, laag - 0.08, 0], [x + 0.02, laag - 0.04, diep], SMEEDIJZER);
}

/** Geschulpte rand van een luifel, met lampjes. */
function bouwRand(m: Metselaar, van: number, tot: number, diep: number, laag: number, stof: Verf) {
  const golven = Math.max(4, Math.round((tot - van) / 0.4));
  const stap = (tot - van) / golven;
  for (let i = 0; i < golven; i++) {
    const x = van + i * stap;
    const punt = (deel: number, zak: number): Plek3 => [x + stap * deel, laag - zak, diep];
    const rand = [punt(0, 0.2), punt(0.5, 0.28), punt(1, 0.2), punt(1, 0), punt(0, 0)];
    m.vlak(rand, stof);
    m.vlak([...rand].reverse(), stof);
    if (i % 3 === 1) m.in(opPlek(x, laag - 0.16, diep - 0.25), () => m.rond([[0.01, 0], [0.05, 0.05], [0.01, 0.1]], 4, LAMP));
  }
}

/** Vierkante parasol van drie meter; ook in de winter staat hij open, alleen bij regen niet. */
export function bouwParasol(m: Metselaar, open: boolean) {
  zuil(m, veelhoek(4, 0.32), 0, 0.09, SMEEDIJZER);
  zuil(m, veelhoek(6, 0.03), 0.09, open ? 2.95 : 2.9, HOUT, { dek: null });
  if (!open) {
    m.rond([[0.03, 1.15], [0.17, 1.25], [0.13, 2.1], [0.05, 2.75], [0.01, 2.95]], 8, DOEK_WIT);
    return m.rond([[0.165, 1.62], [0.18, 1.65], [0.16, 1.68]], 8, HOUT);
  }
  zuil(m, veelhoek(4, 1.45), 2.42, 3.02, DOEK_WIT, { krimp: 0 });
  zuil(m, veelhoek(4, 1.45), 2.24, 2.42, DOEK_WIT, { dek: null });
  // Onderkant en binnenkant van de rand: daar kijk je tegenaan als je eronder zit.
  const hoeken = veelhoek(4, 1.44);
  hoeken.forEach(([ax, az], i) => {
    const [bx, bz] = hoeken[(i + 1) % 4]!;
    m.vlak([[bx, 2.42, bz], [ax, 2.42, az], [0, 2.98, 0]], DOEK_WIT);
    m.vlak([[bx, 2.24, bz], [ax, 2.24, az], [ax, 2.42, az], [bx, 2.42, bz]], DOEK_WIT);
  });
}

/** Zo laag dat je eroverheen de tafels ziet. */
const BAK_M = 0.42;

/** Plantenbak van cortenstaal met groenblijvende struiken. */
export function bouwPlantenbak(m: Metselaar, lang: number) {
  const half = lang / 2;
  blok(m, [-half, 0, -0.24], [half, BAK_M, 0.24], CORTEN, BLAD);
  const aantal = Math.round(lang / 0.42);
  m.laag('ver', () => blok(m, [-half, BAK_M, -0.2], [half, 0.84, 0.2], BLAD));
  m.laag('klein', () => {
  for (let i = 0; i < aantal; i++) {
    const breed = 0.24 + 0.05 * Math.sin(i * 2.4);
    m.in(opPlek(-half + ((i + 0.5) * lang) / aantal, BAK_M - 0.06, 0.03 * Math.cos(i * 3), i * 50), () => {
      m.rond([[breed * 0.7, 0], [breed, 0.12], [breed * 0.8, 0.26 + breed * 0.2], [0.02, 0.38 + breed * 0.3]], 5, BLAD);
    });
  }
  });
}

/** Windscherm: een dichte plaat onderaan en een metalen raam erboven, waar je doorheen kijkt. */
export function bouwWindscherm(m: Metselaar, lang: number) {
  const half = lang / 2;
  blok(m, [-half, 0.08, -0.015], [half, 0.3, 0.015], METAAL);
  blok(m, [-half, 1.06, -0.02], [half, 1.1, 0.02], METAAL);
  const vakken = Math.max(1, Math.round(lang / 1.1));
  for (let i = 0; i <= vakken; i++) {
    const x = -half + (i * lang) / vakken;
    blok(m, [x - 0.02, 0, -0.025], [x + 0.02, 1.1, 0.025], METAAL, null);
  }
}

/** Stoepbord met krijtstrepen; er staat bewust niets leesbaars op. */
export function bouwKrijtbord(m: Metselaar) {
  for (const graden of [0, 180]) m.in(opPlek(0, 0, 0, graden).multiply(new THREE.Matrix4().makeRotationX(-0.2)), () => {
    m.in(opPlek(0, 0, 0.2), () => {
      wand(m, rechthoek(0, 0, 0.62, 1), [{ omtrek: rechthoek(0, 0.14, 0.5, 0.78), diep: 0.015, vulling: KRIJTBORD }], HOUT);
      m.vlak([[-0.31, 1, 0], [0.31, 1, 0], [0.31, 1, -0.03], [-0.31, 1, -0.03]], HOUT);
    });
  });
}
