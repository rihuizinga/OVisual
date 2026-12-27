import type { Vector3Tuple } from 'three';
import {
  GOUD, KRUISSTEEN, LICHTE_STEEN, LIJSTSTEEN, PILASTERSTEEN, SCHOORSTEENSTEEN, SMEEDIJZER, WACHTERSTEEN, WIT,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { standbeeld } from '../vorm/standbeeld';
import type { Stap } from '../vorm/stap';
import type { Punt2, Verf } from '../vorm/typen';
import { blok, opPlek, plaatje, veelhoek, zuil } from '../vorm/vormen';
import { GOOT, HALF, PILASTERS, SCHOORSTEEN_TOP, SCHOORSTENEN } from './maten';

const BOL: readonly Punt2[] = [[0.2, 0], [0.1, 0.12], [0.1, 0.22], [0.26, 0.42], [0.26, 0.58], [0.08, 0.8], [0.03, 1.15]];

/** Balustrade boven de voorgevel. */
export function bouwBalustrade(m: Metselaar, fijn: boolean) {
  for (const kant of [-1, 1]) {
    const [van, tot] = [Math.min(kant * 3.3, kant * HALF), Math.max(kant * 3.3, kant * HALF)];
    if (!fijn) {
      blok(m, [van, GOOT, 0.1], [tot, 12.7, 0.2], PILASTERSTEEN);
      continue;
    }
    blok(m, [van, GOOT, -0.02], [tot, GOOT + 0.12, 0.34], LIJSTSTEEN);
    blok(m, [van, 12.55, -0.02], [tot, 12.72, 0.34], LIJSTSTEEN);
    for (let x = van + 0.2; x < tot; x += 0.32) {
      m.laag('ver', () => plaatje(m, x, 0.075, GOOT + 0.1, 12.55, 0.2, PILASTERSTEEN));
      m.laag('klein', () => m.in(opPlek(x, GOOT + 0.1, 0.16), () => {
        m.rond([[0.08, 0], [0.11, 0.33], [0.05, 0.7], [0.09, 0.8]], 5, PILASTERSTEEN);
      }));
    }
  }
}

/** Sokkels boven de pilasters: witte obelisken naast de middentop, dan bollen. Op de hoeken komen de wachters. */
export function bouwBeelden(m: Metselaar, fijn: boolean) {
  for (const x of PILASTERS.flatMap((plek) => [plek, -plek])) {
    const nr = PILASTERS.findIndex((plek) => plek === Math.abs(x));
    blok(m, [x - 0.4, GOOT, -0.05], [x + 0.4, 12.85, 0.6], LIJSTSTEEN);
    m.in(opPlek(x, 12.85, 0.28), () => {
      if (nr === 0) return obelisk(m);
      if (!fijn) return;
      if (nr === 1) m.rond(BOL, 8, LICHTE_STEEN);
    });
  }
}

function obelisk(m: Metselaar) {
  blok(m, [-0.3, 0, -0.3], [0.3, 0.35, 0.3], WIT);
  zuil(m, veelhoek(4, 0.22), 0.35, 2.7, KRUISSTEEN, { krimp: 0.25 });
  m.in(opPlek(0, 2.65, 0), () => m.rond([[0.03, 0], [0.12, 0.14], [0.02, 0.3]], 6, GOUD));
}

/** Op de hoeken staat een donker verweerde wachter, met de staf in zijn buitenste hand. */
export const WACHTERS: readonly Stap[] = ([['wachterlinks', -1], ['wachterrechts', 1]] as const).map(([soort, kant]) => {
  const zet = standbeeld(soort, opPlek(kant * PILASTERS[2], 12.85, 0.28), WACHTERSTEEN);
  return (m, fijn) => fijn && zet(m, fijn);
});

/** Vier vierkante schoorstenen van grijze steen, met een brede dekplaat en een open smeedijzeren kroontje. */
export function bouwSchoorstenen(m: Metselaar, fijn: boolean) {
  const top = SCHOORSTEEN_TOP;
  for (const [x, z] of SCHOORSTENEN) {
    const vierkant = (half: number, van: number, tot: number, verf: Verf) =>
      blok(m, [x - half, van, z - half], [x + half, tot, z + half], verf);
    vierkant(0.62, 14.4, top - 0.3, SCHOORSTEENSTEEN);
    vierkant(0.88, top - 0.3, top, LIJSTSTEEN);
    if (!fijn) continue;
    vierkant(0.74, top - 0.62, top - 0.3, SCHOORSTEENSTEEN);
    vierkant(0.72, 17.4, 17.6, LIJSTSTEEN);
    m.in(opPlek(x, top, z), () => kroontje(m));
  }
}

/** Vier gebogen spijlen die bovenaan bij elkaar komen, met een punt erop. */
function kroontje(m: Metselaar) {
  const boog: readonly Punt2[] = [[0.5, 0], [0.62, 0.45], [0.42, 0.85], [0, 1.05]];
  for (const [kx, kz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    boog.slice(1).forEach(([uit, y], i) => {
      const [vorig, onder] = boog[i]!;
      balkje(m, [kx * vorig, onder, kz * vorig], [kx * uit, y, kz * uit]);
    });
  }
  balkje(m, [0, 1, 0], [0, 1.6, 0]);
}

/** Dun ijzer van drie vlakken; op deze hoogte zie je geen ronding. */
function balkje(m: Metselaar, van: Vector3Tuple, tot: Vector3Tuple) {
  const hoeken = [0, 1, 2].map((i) => [Math.cos((i * 2 * Math.PI) / 3) * 0.035, Math.sin((i * 2 * Math.PI) / 3) * 0.035] as const);
  const punt = ([x, y, z]: Vector3Tuple, i: number): Vector3Tuple => [x + hoeken[i % 3]![0], y, z + hoeken[i % 3]![1]];
  for (let i = 0; i < 3; i++) m.vlak([punt(van, i + 1), punt(van, i), punt(tot, i), punt(tot, i + 1)], SMEEDIJZER);
}
