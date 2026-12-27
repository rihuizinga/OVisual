import type { Metselaar } from '../markt/vorm/metselaar';
import { kroonlijst, profiel } from '../markt/vorm/profiel';
import { blok, boog, opMuur, opPlek, plaat, rechthoek, wand } from '../markt/vorm/vormen';
import { koepel, schuin } from './dak';
import { DUISTER, GOUD, GRANIET, HOUT, LEI, STEEN, ZANDSTEEN } from './kleuren';
import { LAGEN, MIDDEN, TOREN } from './maten';
import { gatVan, omlijst, type Venster } from './raam';
import { hoekblokken, obelisk, slinger, speklagen } from './versiering';

const HALF = (TOREN.tot - TOREN.van) / 2;
const RAMEN: readonly Venster[] = [
  { x: 0, y: 1.25, breed: 1.4, hoog: 2.3 }, { x: 0, y: LAGEN.een + 1.1, breed: 1.4, hoog: 2.6, kop: 'fronton' },
  { x: 0, y: LAGEN.twee + 1.1, breed: 1.4, hoog: 2.5, rond: true },
];

/** Voorkant en zijkanten van één toren. */
function muren(m: Metselaar, fijn: boolean) {
  const { diep, goot } = TOREN;
  wand(m, rechthoek(0, 0, HALF * 2, goot), RAMEN.map(gatVan), STEEN);
  for (const raam of RAMEN) omlijst(m, raam, fijn);
  opMuur(m, [-HALF, 0, 0], [HALF, 0.95, 0.16], GRANIET);
  for (const kant of [-1, 1]) {
    if (fijn) hoekblokken(m, kant * HALF, kant, 0.95, goot - 0.6);
    m.in(opPlek(kant * HALF, 0, -diep / 2, kant * 90), () => {
      wand(m, rechthoek(0, 0, diep, goot), [], STEEN);
      if (fijn) hoekblokken(m, -kant * (diep / 2), -kant, 0.95, goot - 0.6);
      profiel(m, kroonlijst(goot - 0.6, 0.6, 0.45), -diep / 2, diep / 2 + 0.3, ZANDSTEEN);
    });
  }
  // Boven het dak zie je de rug.
  m.in(opPlek(0, 0, -diep, 180), () => plaat(m, rechthoek(0, MIDDEN.goot, HALF * 2, goot - MIDDEN.goot), 0, 0, STEEN));
  for (const y of [LAGEN.een, LAGEN.twee, goot - 0.6]) profiel(m, kroonlijst(y, 0.6, 0.45), -HALF - 0.3, HALF + 0.3, ZANDSTEEN);
  if (!fijn) return;
  speklagen(m, -HALF + 0.7, HALF - 0.7, [1.8, 2.8, 6.9, 7.9, 8.9, 12.4, 13.4, 14.4], RAMEN);
  for (const kant of [-1, 1]) slinger(m, kant * 0.6, goot - 0.8, 1.1);
}

/** Dakkapel op de koepel, met een obelisk aan elke kant. */
function dakkapel(m: Metselaar, fijn: boolean) {
  const y = TOREN.goot;
  blok(m, [-0.75, y, -1.4], [0.75, y + 1.5, 0.1], ZANDSTEEN);
  plaat(m, [[-0.95, y + 1.5], [0.95, y + 1.5], [0, y + 2.15]], -1.6, 0.2, ZANDSTEEN);
  plaat(m, boog(0, y + 0.3, 0.75, 1, false, 5), 0.1, 0.13, DUISTER);
  for (const kant of [-1, 1]) obelisk(m, kant * 1.45, y, -0.15, 1.6, fijn);
}

/** Houten lantaarn met vier open bogen en een spitsje. */
function lantaarn(m: Metselaar, fijn: boolean) {
  const { koepel: voet, top } = TOREN;
  m.in(opPlek(0, voet - 0.15, -TOREN.diep / 2), () => {
    blok(m, [-0.72, 0, -0.72], [0.72, 0.2, 0.72], HOUT);
    blok(m, [-0.5, 0.2, -0.5], [0.5, 1.3, 0.5], HOUT);
    for (const graden of [0, 90, 180, 270]) {
      m.in(opPlek(0, 0, 0, graden), () => plaat(m, boog(0, 0.3, 0.55, 0.9, false, 4), 0.5, 0.52, DUISTER));
    }
    blok(m, [-0.66, 1.3, -0.66], [0.66, 1.42, 0.66], HOUT);
    const spits = top - voet - 0.3;
    schuin(m, [[-0.7, 0.7, -0.7, 0.7, 1.42], [-0.32, 0.32, -0.32, 0.32, 1.85], [-0.04, 0.04, -0.04, 0.04, spits + 0.35]], LEI);
    if (fijn) m.in(opPlek(0, spits + 0.3, 0), () => m.rond([[0.03, 0], [0.12, 0.16], [0.02, 0.32], [0.02, 0.8]], 6, GOUD));
  });
}

/** De twee hoektorens met een leien koepel en een houten lantaarn. */
export function bouwTorens(m: Metselaar, fijn: boolean) {
  const { van, tot, voor, diep, goot, koepel: rond } = TOREN;
  for (const kant of [-1, 1]) {
    m.in(opPlek((kant * (van + tot)) / 2, 0, voor), () => {
      muren(m, fijn);
      koepel(m, [-HALF - 0.15, HALF + 0.15, -diep - 0.15, 0.15, goot], rond, 0.6, LEI, fijn ? 7 : 4);
      dakkapel(m, fijn);
      lantaarn(m, fijn);
    });
  }
}
