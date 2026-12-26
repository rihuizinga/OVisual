import { GOUD, GRIJZE_STEEN, LICHTE_STEEN, ROOD, SMEEDIJZER, WIT } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat, rechthoek, wand } from '../vorm/vormen';
import { GOOT, HALF, PILASTERS, SCHOORSTEEN_TOP, SCHOORSTENEN } from './maten';

/** Helft van de omtrek van het topstuk, van onder naar boven; de sprongen in breedte komen uit de hoogtekaart. */
const TOP: readonly Punt2[] = [
  [3.3, 11.7], [3.3, 13.2], [2.9, 13.4], [2.75, 15.4], [2.2, 15.7], [1.75, 16.4], [1.65, 17.6], [1.9, 17.8], [0, 18.9],
];
const BEELD: readonly Punt2[] = [
  [0.3, 0], [0.32, 0.15], [0.24, 0.75], [0.16, 1.05], [0.23, 1.3], [0.1, 1.5], [0.07, 1.56], [0.12, 1.68], [0.1, 1.82], [0.01, 1.9],
];
const BOL: readonly Punt2[] = [[0.2, 0], [0.1, 0.12], [0.1, 0.22], [0.26, 0.42], [0.26, 0.58], [0.08, 0.8], [0.03, 1.15]];

/** Hoge middentop met Vrouwe Justitia in een nis en het wapen met de rode leeuw eronder. */
export function bouwMiddentop(m: Metselaar, fijn: boolean) {
  const omtrek = [...TOP.map(([x, y]): Punt2 => [-x, y]).reverse().slice(1), ...TOP].reverse();
  // Voorkant met een echte nis, en een plaat erachter als rug.
  const nis = boog(0, 14.55, 1.25, 2.6, false);
  m.in(opPlek(0, 0, 0.3), () => wand(m, tegenDeKlok(omtrek), [{ omtrek: nis, diep: 0.5, vulling: GRIJZE_STEEN }], LICHTE_STEEN));
  plaat(m, tegenDeKlok(omtrek), -0.75, -0.25, GRIJZE_STEEN, true);
  randen(m, omtrek);
  if (!fijn) return;
  m.in(opPlek(0, 14.6, 0.12), () => m.rond(BEELD, 10, WIT));
  blok(m, [-0.95, 14.2, 0.3], [0.95, 14.5, 0.55], LICHTE_STEEN);
  blok(m, [-1.95, 17.55, 0.3], [1.95, 17.8, 0.5], LICHTE_STEEN);
  blok(m, [-3.3, 13.15, 0.3], [3.3, 13.4, 0.5], LICHTE_STEEN);
  plaat(m, rechthoek(0, 12.05, 1.0, 1.05), 0.3, 0.38, GOUD);
  plaat(m, schild(0, 12.12, 0.74, 0.9), 0.38, 0.46, ROOD);
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * 2.3, 13.5, 0.4), () => m.rond(BOL.map(([r, y]) => [r * 1.15, y * 1.5] as const), 8, GOUD));
    m.in(opPlek(kant * 2.95, 13.4, 0), () => m.rond(BOL, 8, LICHTE_STEEN));
  }
  m.in(opPlek(0, 18.7, 0), () => m.rond(BOL, 8, GOUD));
}

const tegenDeKlok = (omtrek: readonly Punt2[]): Punt2[] => {
  const oppervlak = omtrek.reduce((som, [ax, ay], i) => {
    const [bx, by] = omtrek[(i + 1) % omtrek.length]!;
    return som + ax * by - bx * ay;
  }, 0);
  return oppervlak > 0 ? [...omtrek] : [...omtrek].reverse();
};

/** Zijkanten van het topstuk, tussen de voorkant en de rug. */
function randen(m: Metselaar, omtrek: readonly Punt2[]) {
  const om = tegenDeKlok(omtrek);
  om.forEach(([ax, ay], i) => {
    const [bx, by] = om[(i + 1) % om.length]!;
    if (Math.hypot(ax - bx, ay - by) > 1e-6 && Math.max(ay, by) > GOOT) {
      m.vlak([[ax, ay, 0.3], [ax, ay, -0.25], [bx, by, -0.25], [bx, by, 0.3]], LICHTE_STEEN);
    }
  });
}

function schild(x: number, y: number, breed: number, hoog: number): Punt2[] {
  const half = breed / 2;
  return [[x, y], [x + half * 0.7, y + hoog * 0.2], [x + half, y + hoog * 0.5], [x + half, y + hoog], [x - half, y + hoog],
    [x - half, y + hoog * 0.5], [x - half * 0.7, y + hoog * 0.2]];
}

/** Balustrade boven de voorgevel, met beelden en bollen boven de pilasters. */
export function bouwBalustrade(m: Metselaar, fijn: boolean) {
  for (const kant of [-1, 1]) {
    const [van, tot] = [Math.min(kant * 3.3, kant * HALF), Math.max(kant * 3.3, kant * HALF)];
    if (!fijn) {
      blok(m, [van, GOOT, 0], [tot, 12.7, 0.3], LICHTE_STEEN);
      continue;
    }
    blok(m, [van, 12.55, 0.02], [tot, 12.72, 0.3], LICHTE_STEEN);
    for (let x = van + 0.2; x < tot; x += 0.32) {
      m.in(opPlek(x, GOOT, 0.16), () => m.rond([[0.1, 0], [0.06, 0.1], [0.11, 0.35], [0.05, 0.75], [0.09, 0.85]], 5, LICHTE_STEEN));
    }
  }
  for (const x of PILASTERS.flatMap((plek) => [plek, -plek])) {
    blok(m, [x - 0.4, GOOT, -0.05], [x + 0.4, 12.8, 0.6], LICHTE_STEEN);
    const beeld = Math.abs(x) !== PILASTERS[1];
    if (fijn) m.in(opPlek(x, 12.8, 0.28), () => m.rond(beeld ? BEELD : BOL, 8, LICHTE_STEEN));
  }
}

/** Vier hoge schoorstenen met een smeedijzeren sierstuk. */
export function bouwSchoorstenen(m: Metselaar, fijn: boolean) {
  for (const [x, z] of SCHOORSTENEN) {
    const top = SCHOORSTEEN_TOP - 1.3;
    blok(m, [x - 0.85, 15, z - 0.5], [x + 0.85, top, z + 0.5], GRIJZE_STEEN);
    if (!fijn) continue;
    blok(m, [x - 1, top - 0.35, z - 0.65], [x + 1, top, z + 0.65], LICHTE_STEEN);
    for (const dx of [-0.6, 0, 0.6]) blok(m, [x + dx - 0.03, top, z - 0.03], [x + dx + 0.03, top + (dx ? 0.8 : 1.3), z + 0.03], SMEEDIJZER);
    blok(m, [x - 0.62, top + 0.55, z - 0.03], [x + 0.62, top + 0.61, z + 0.03], SMEEDIJZER);
  }
}
