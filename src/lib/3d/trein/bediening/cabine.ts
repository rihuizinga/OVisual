import type { Omtrek, Toilet } from '../plan/typen';
import { bouwSanitair, STAAL } from './sanitair';
import { kleur, stof, type Bouwer, type Kleur, type Punt3 } from '../vorm/bouwer';

export const DEUR_HOOG = 2.02;
const DIK = 0.05;
const WAND = kleur('#dcdad2');
const TEGEL = stof('#d3d3cd', 0, 0.35);
/** Onderaan is de wand wat groezelig van schoenen en dweilen. */
const VUIL = stof('#aaa59a', 0, 0.2);
const DONKER = kleur('#24282c');
const GEEL = kleur('#e8c21c');
// Warmer dan het lijkt: de blauwe hemel kleurt hem grijs.
const VLOER = stof('#5d5344', 0, 0.3);
const SPIEGEL: Kleur = [0.5, 0.55, 0.57, 0.94];
const SPIEGELBOVEN: Kleur = [0.85, 0.88, 0.9, 0.94];

/** Waar alles in een toilet zit, in meters vanaf de neus van de trein. */
export function maakCabine(wc: Toilet, omtrek: Omtrek, begin = 0) {
  const { van, tot, vloer, wand, ruim, boven, deur } = wc;
  const buiten = (langs: number, hoog: number) => omtrek.breedte(langs, vloer + hoog) - 0.03;
  const was = ruim ? van + (tot - van) * 0.52 : van + Math.min(0.44, (tot - van) * 0.3);
  // In een kort toilet schuift het papier voorbij de afvalbak, naast de pot.
  const papier = Math.max(tot - 0.56, Math.min(tot - 0.12, was + 0.47));
  const pot = { langs: tot - 0.4, opzij: ruim ? 0.62 : (wand + 1.28) / 2 };
  const plek = (langs: number, hoog: number, opzij: number): Punt3 => [langs + begin, vloer + hoog, opzij];
  const opWand = (langs: number, hoog: number, uit = 0): Punt3 => plek(langs, hoog, buiten(langs, hoog) - uit);
  return {
    ruim, wand, vloer, boven, begin, pot, was, buiten,
    van: van + begin, tot: tot + begin,
    deur: { van: deur.van + begin, tot: deur.tot + begin, breed: deur.tot - deur.van, vouwt: deur.vouwt },
    plek, opWand,
    /** Wand aan de gangkant, van binnen en van buiten. */
    bijKnoppen: (hoog: number, binnen: boolean) => plek(van + 0.11, hoog, wand + (binnen ? 1 : -1) * (DIK / 2 + 0.004)),
    kraan: opWand(was, 1.0, 0.16), zeep: opWand(was - 0.19, 1.12, 0.05), droger: opWand(was + 0.27, 1.22, 0.07),
    papier: opWand(papier, 0.72, 0.07), bak: opWand(was + 0.27, 0.5, 0.08),
    spoelknop: plek(tot - 0.02, 1.08, pot.opzij), alarm: plek(tot - 0.02, 0.95, pot.opzij - 0.3),
    tafel: plek(van + 0.06, 0.85, 0.72),
  };
}

export type Cabine = ReturnType<typeof maakCabine>;

/** Wanden rondom met een echte deuropening, en een lichte betegelde binnenkant. Ook van veraf te zien door de ramen. */
export function bouwCabinewanden(uit: Bouwer, cabine: Cabine) {
  const { van, tot, wand, vloer, boven, deur, begin, buiten } = cabine;
  const blok = (a: number, b: number, onder: number, top: number) => {
    if (b - a < 0.01) return;
    uit.doos([(a + b) / 2, (onder + top) / 2, wand], [b - a, DIK, top - onder], WAND);
    // Van binnen betegeld, zonder zon.
    const z = wand + DIK / 2 + 0.002;
    uit.beschut = 1;
    uit.vlak([b, onder, z], [a, onder, z], [a, top, z], [b, top, z], TEGEL);
    uit.beschut = 0;
  };
  blok(van, deur.van, vloer, boven);
  blok(deur.tot, tot, vloer, boven);
  blok(deur.van, deur.tot, vloer + DEUR_HOOG, boven);
  uit.beschut = 1;
  uit.vlak([van, vloer + 0.008, 1.3], [tot, vloer + 0.008, 1.3], [tot, vloer + 0.008, wand], [van, vloer + 0.008, wand], VLOER);
  const rijen = 10;
  for (let r = 0; r < rijen; r++) {
    const [h0, h1] = [((boven - vloer) * r) / rijen, ((boven - vloer) * (r + 1)) / rijen];
    const rand = (langs: number, hoog: number): Punt3 => [langs, vloer + hoog, buiten(langs - begin, Math.max(0.05, hoog))];
    const [laag, hoog] = [r === 0 ? VUIL : TEGEL, TEGEL];
    uit.beschut = 1;
    uit.vlak(rand(van, h0), rand(tot, h0), rand(tot, h1), rand(van, h1), laag, hoog);
    for (const langs of [van, tot]) {
      const [a, b] = [rand(langs, h0), rand(langs, h1)];
      for (const dik of [-0.012, 0.012]) {
        const [x, tint] = [langs + dik, (dik > 0) === (langs === van) ? TEGEL : WAND];
        uit.beschut = Number(tint === TEGEL);
        uit.vlak([x, a[1], wand], [x, a[1], a[2] + 0.04], [x, b[1], b[2] + 0.04], [x, b[1], wand], tint);
      }
    }
  }
  uit.beschut = 0;
}

/** Vaste spullen in het toilet; alleen dichtbij te zien. */
export function bouwCabine(uit: Bouwer, cabine: Cabine) {
  uit.beschut = 1;
  bouwSanitair(uit, cabine, DEUR_HOOG);
  const { tot, alarm, was, begin } = cabine;
  // Rand om de spiegel.
  const [laag, hoog] = [cabine.opWand(was, 1.29, 0.012), cabine.opWand(was, 1.86, 0.012)];
  const [links, rechts] = [was - 0.21 + begin, was + 0.15 + begin];
  for (const [, y1, z1] of [laag, hoog]) uit.buis([links, y1, z1], [rechts, y1, z1], STAAL, 0.012);
  for (const x1 of [links, rechts]) uit.buis([x1, laag[1], laag[2]], [x1, hoog[1], hoog[2]], STAAL, 0.012);
  uit.doos([tot - 0.018, cabine.vloer + 1.08, cabine.pot.opzij], [0.012, 0.16, 0.12], STAAL);
  uit.doos([tot - 0.018, alarm[1], alarm[2]], [0.012, 0.12, 0.16], GEEL);
  for (const binnen of [true, false]) {
    const [kx, ky, kz] = cabine.bijKnoppen(1.02, binnen);
    uit.doos([kx, ky, kz], [0.12, 0.012, binnen ? 0.42 : 0.24], DONKER);
  }
  uit.beschut = 0;
}

/** Een spiegel zonder tweede beeld: hij kaatst alleen de lucht en het licht, met een verloop. */
export function bouwSpiegel(glas: Bouwer, { was, opWand, begin }: Cabine) {
  const [a, b] = [was - 0.2 + begin, was + 0.14 + begin];
  const [laag, hoog] = [opWand(was, 1.3, 0.02), opWand(was, 1.85, 0.02)];
  glas.vlak([a, laag[1], laag[2]], [b, laag[1], laag[2]], [b, hoog[1], hoog[2]], [a, hoog[1], hoog[2]], SPIEGEL, SPIEGELBOVEN);
}
