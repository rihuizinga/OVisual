import type { Vector3Tuple } from 'three';
import { GOUD, GRIJZE_STEEN, LICHTE_STEEN, ROOD, SMEEDIJZER, WIT } from '../kleuren';
import { figuur } from '../vorm/figuur';
import type { Metselaar } from '../vorm/metselaar';
import { krul, omlijsting, schelp, staaf, tegenDeKlok, wapen } from '../vorm/sieraad';
import type { Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat, wand } from '../vorm/vormen';
import { GOOT, HALF, PILASTERS, SCHOORSTEEN_TOP, SCHOORSTENEN } from './maten';

/** Helft van de omtrek van het topstuk, van onder naar boven; de sprongen in breedte komen uit de hoogtekaart. */
const TOP: readonly Punt2[] = [
  [3.3, 11.7], [3.3, 13.2], [3.05, 13.4], [3.12, 13.75], [3.02, 14.15], [2.8, 14.5], [2.7, 15], [2.6, 15.4], [2.35, 15.75], [2, 15.95],
  [1.8, 16.3], [1.65, 16.9], [1.65, 17.6], [1.9, 17.8], [0, 18.9],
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
  m.in(opPlek(0, 14.58, 0.08), () => justitia(m));
  plaat(m, omlijsting(nis, 0.18), 0.3, 0.42, GOUD);
  blok(m, [-0.95, 14.2, 0.3], [0.95, 14.5, 0.55], LICHTE_STEEN);
  blok(m, [-1.95, 17.55, 0.3], [1.95, 17.8, 0.5], LICHTE_STEEN);
  blok(m, [-3.3, 13.15, 0.3], [3.3, 13.4, 0.5], LICHTE_STEEN);
  m.in(opPlek(0, 11.95, 0.3), () => wapen(m, 0.72, GOUD, GOUD, ROOD));
  m.in(opPlek(0, 17.95, 0.3), () => schelp(m, 0.42, 0.16, GOUD));
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * 1.75, 12.05, 0.3), () => wapen(m, 0.52, WIT, GOUD));
    m.in(opPlek(0, 0, 0.3), () => {
      krul(m, kant * 2.45, 13.98, 0.56, kant, LICHTE_STEEN);
      krul(m, kant * 1.72, 16, 0.38, -kant, LICHTE_STEEN);
    });
    m.in(opPlek(kant * 2.95, 13.4, 0), () => m.rond(BOL, 8, LICHTE_STEEN));
  }
  m.in(opPlek(0, 18.7, 0), () => m.rond(BOL, 8, GOUD));
}

/** Vrouwe Justitia met zwaard en weegschaal. */
function justitia(m: Metselaar) {
  figuur(m, {
    verf: WIT,
    hoog: 1.9,
    armen: [[[-0.36, 1.12, 0.06], [-0.4, 1.3, 0.24]], [[0.35, 1.16, 0.08], [0.38, 1.36, 0.26]]],
    extra() {
      staaf(m, [-0.4, 1.18, 0.26], [-0.44, 2.02, 0.26], 0.028, 0.014, GOUD, 4);
      staaf(m, [-0.52, 1.36, 0.26], [-0.3, 1.38, 0.26], 0.022, 0.022, GOUD, 4);
      staaf(m, [0.2, 1.36, 0.27], [0.54, 1.36, 0.27], 0.018, 0.018, GOUD, 4);
      for (const x of [0.22, 0.52]) {
        staaf(m, [x, 1.36, 0.27], [x, 1.06, 0.27], 0.008, 0.008, GOUD, 3);
        m.in(opPlek(x, 1.02, 0.27), () => m.rond([[0.01, 0], [0.08, 0.05], [0.09, 0.07], [0.01, 0.072]], 8, GOUD));
      }
    },
  });
}

/** Staand beeld op de balustrade, met een staf aan de buitenkant. */
function wachter(m: Metselaar, kant: number) {
  const buiten: [Vector3Tuple, Vector3Tuple] = [[kant * 0.38, 1.2, 0.05], [kant * 0.46, 1.36, 0.2]];
  const binnen: [Vector3Tuple, Vector3Tuple] = [[-kant * 0.34, 1.12, 0.04], [-kant * 0.12, 1.08, 0.24]];
  figuur(m, {
    verf: LICHTE_STEEN,
    hoog: 1.9,
    armen: kant > 0 ? [binnen, buiten] : [buiten, binnen],
    extra: () => staaf(m, [kant * 0.46, 0, 0.21], [kant * 0.46, 1.95, 0.21], 0.025, 0.02, LICHTE_STEEN, 5),
  });
}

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

/** Balustrade boven de voorgevel. */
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
}

/** Sokkels boven de pilasters, met om en om een beeld en een bol. */
export function bouwBeelden(m: Metselaar, fijn: boolean) {
  for (const x of PILASTERS.flatMap((plek) => [plek, -plek])) {
    blok(m, [x - 0.4, GOOT, -0.05], [x + 0.4, 12.8, 0.6], LICHTE_STEEN);
    const beeld = Math.abs(x) !== PILASTERS[1];
    if (fijn) m.in(opPlek(x, 12.8, 0.28), () => (beeld ? wachter(m, Math.sign(x)) : m.rond(BOL, 8, LICHTE_STEEN)));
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
