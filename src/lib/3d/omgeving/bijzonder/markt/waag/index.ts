import { DEUR, DEURPANEEL, LICHTE_STEEN, ROOM, RUITJES, ZANDSTEEN } from '../kleuren';
import { bouwLuifel } from '../terras/meubels';
import type { Metselaar } from '../vorm/metselaar';
import type { Stap } from '../vorm/stap';
import { omlijsting } from '../vorm/sieraad';
import type { Gat, Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat, rechthoek, wand } from '../vorm/vormen';

/**
 * De Waag, Markt 11, BAG 0503100000022332, achter het stadhuis. Gemeten: de breedte en plek van de voorgevel (BAG), de goot op
 * 9 meter (AHN) en de luifel (AHN). Geschat: de indeling van de gevel uit 1770. Het gebouw erachter komt van het Kadaster.
 */
export const PLEK = { lat: 52.0112623, lng: 4.3581077 };
export const KIJKT_NAAR = 67.3;

const [HALF, GOOT, LAAG] = [6, 9, 4.7];
/** Net voor de muur van het Kadaster, zodat die er niet doorheen schijnt. */
const VOOR = opPlek(0, 0, 0.75);
const DEUREN = [-3.9, 0, 3.9] as const;

/** Rechte raamkozijnen met een middenstijl en een dwarsbalk. */
function kozijn(m: Metselaar, x: number, y: number, breed: number, hoog: number) {
  blok(m, [x - 0.05, y, -0.2], [x + 0.05, y + hoog, -0.1], ROOM);
  blok(m, [x - breed / 2, y + hoog * 0.6, -0.2], [x + breed / 2, y + hoog * 0.6 + 0.08, -0.09], ROOM);
  blok(m, [x - breed / 2 - 0.12, y - 0.16, 0], [x + breed / 2 + 0.12, y, 0.14], LICHTE_STEEN);
}

function voorgevel(m: Metselaar, fijn: boolean) {
  const deur = (x: number) => boog(x, 0.15, 2.1, 3.7, false, 7);
  const raam = { y: 5.7, breed: 1.3, hoog: 2.3 };
  const gaten: Gat[] = [
    ...DEUREN.map((x) => ({ omtrek: deur(x), diep: 0.4, vulling: x === 0 ? DEUR : RUITJES, dag: LICHTE_STEEN })),
    ...DEUREN.map((x) => ({ omtrek: rechthoek(x, raam.y, raam.breed, raam.hoog), diep: 0.24, vulling: RUITJES })),
  ];
  wand(m, rechthoek(0, 0, HALF * 2, GOOT), gaten, ZANDSTEEN);
  if (!fijn) return;
  for (const x of DEUREN) plaat(m, omlijsting(deur(x), 0.24), 0, 0.12, LICHTE_STEEN);
  for (const x of DEUREN) kozijn(m, x, raam.y, raam.breed, raam.hoog);
  blok(m, [-0.04, 0.15, -0.4], [0.04, 3.6, -0.34], DEURPANEEL);
  for (let y = 0.5; y < 2.8; y += 0.55) for (const x of [-1.95, 1.95]) blok(m, [x - 0.62, y, 0], [x + 0.62, y + 0.46, 0.05], LICHTE_STEEN);
}

/** Pilasters, lijsten en een driehoekige bekroning. */
function lijstwerk(m: Metselaar) {
  for (const kant of [-1, 1]) blok(m, [kant * (HALF - 0.1) - 0.1, 0, -0.9], [kant * (HALF - 0.1) + 0.1, GOOT, -0.01], ZANDSTEEN);
  for (const x of [-5.55, -1.95, 1.95, 5.55]) {
    blok(m, [x - 0.36, LAAG + 0.4, 0], [x + 0.36, GOOT - 0.6, 0.16], LICHTE_STEEN);
    blok(m, [x - 0.44, GOOT - 0.9, 0], [x + 0.44, GOOT - 0.6, 0.24], LICHTE_STEEN);
  }
  for (const [van, tot, uit] of [[LAAG, LAAG + 0.4, 0.2], [GOOT - 0.6, GOOT - 0.2, 0.22], [GOOT - 0.2, GOOT + 0.1, 0.42]] as const) {
    blok(m, [-HALF, van, -0.1], [HALF, tot, uit], LICHTE_STEEN);
  }
  const top: Punt2[] = [[-2.6, GOOT + 0.1], [2.6, GOOT + 0.1], [0, GOOT + 1.7]];
  plaat(m, top, -0.5, 0.14, ZANDSTEEN, true);
  for (const kant of [-1, 1]) {
    const lijst: Punt2[] = [[2.85, GOOT + 0.1], [2.85, GOOT + 0.32], [0, GOOT + 2.05], [0, GOOT + 1.75]];
    plaat(m, kant > 0 ? lijst : lijst.map(([x, y]): Punt2 => [-x, y]).reverse(), -0.6, 0.36, LICHTE_STEEN, true);
  }
}

export const STAPPEN: readonly Stap[] = [
  (m, fijn) => m.in(VOOR, () => voorgevel(m, fijn)),
  (m) => m.in(VOOR, () => lijstwerk(m)),
  (m, fijn) => {
    if (fijn) bouwLuifel(m, { van: -4.6, tot: 5, diep: 1.8 });
  },
];
