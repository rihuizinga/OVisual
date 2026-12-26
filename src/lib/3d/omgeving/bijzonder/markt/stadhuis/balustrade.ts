import type { Vector3Tuple } from 'three';
import { GOUD, KRUISSTEEN, LICHTE_STEEN, LIJSTSTEEN, LOOD, SMEEDIJZER, STEEN_BOVEN, WIT, ZWARTE_STEEN } from '../kleuren';
import { figuur } from '../vorm/figuur';
import type { Metselaar } from '../vorm/metselaar';
import { krul, staaf } from '../vorm/sieraad';
import type { Punt2 } from '../vorm/typen';
import { blok, opPlek, veelhoek, zuil } from '../vorm/vormen';
import { GOOT, HALF, PILASTERS, SCHOORSTEEN_TOP, SCHOORSTENEN } from './maten';

const BOL: readonly Punt2[] = [[0.2, 0], [0.1, 0.12], [0.1, 0.22], [0.26, 0.42], [0.26, 0.58], [0.08, 0.8], [0.03, 1.15]];

/** Donker verweerd beeld op de hoek, met een staf aan de buitenkant. */
function wachter(m: Metselaar, kant: number) {
  const buiten: [Vector3Tuple, Vector3Tuple] = [[kant * 0.38, 1.2, 0.05], [kant * 0.46, 1.36, 0.2]];
  const binnen: [Vector3Tuple, Vector3Tuple] = [[-kant * 0.34, 1.12, 0.04], [-kant * 0.12, 1.08, 0.24]];
  figuur(m, {
    verf: ZWARTE_STEEN,
    hoog: 1.9,
    armen: kant > 0 ? [binnen, buiten] : [buiten, binnen],
    extra: () => staaf(m, [kant * 0.46, 0, 0.21], [kant * 0.46, 1.95, 0.21], 0.025, 0.02, ZWARTE_STEEN, 5),
  });
}

/** Balustrade boven de voorgevel. */
export function bouwBalustrade(m: Metselaar, fijn: boolean) {
  for (const kant of [-1, 1]) {
    const [van, tot] = [Math.min(kant * 3.3, kant * HALF), Math.max(kant * 3.3, kant * HALF)];
    if (!fijn) {
      blok(m, [van, GOOT, 0], [tot, 12.7, 0.3], STEEN_BOVEN);
      continue;
    }
    blok(m, [van, GOOT, 0], [tot, GOOT + 0.12, 0.34], LIJSTSTEEN);
    blok(m, [van, 12.55, 0], [tot, 12.72, 0.34], LIJSTSTEEN);
    for (let x = van + 0.2; x < tot; x += 0.32) {
      m.in(opPlek(x, GOOT + 0.1, 0.16), () => m.rond([[0.1, 0], [0.06, 0.08], [0.11, 0.33], [0.05, 0.7], [0.09, 0.8]], 5, STEEN_BOVEN));
    }
  }
}

/** Sokkels boven de pilasters: witte obelisken naast de middentop, dan bollen, en op de hoeken donkere beelden. */
export function bouwBeelden(m: Metselaar, fijn: boolean) {
  for (const x of PILASTERS.flatMap((plek) => [plek, -plek])) {
    const nr = PILASTERS.findIndex((plek) => plek === Math.abs(x));
    blok(m, [x - 0.4, GOOT, -0.05], [x + 0.4, 12.85, 0.6], LIJSTSTEEN);
    m.in(opPlek(x, 12.85, 0.28), () => {
      if (nr === 0) return obelisk(m);
      if (!fijn) return;
      if (nr === 1) m.rond(BOL, 8, LICHTE_STEEN);
      else wachter(m, Math.sign(x));
    });
  }
}

function obelisk(m: Metselaar) {
  blok(m, [-0.3, 0, -0.3], [0.3, 0.35, 0.3], WIT);
  zuil(m, veelhoek(4, 0.22), 0.35, 2.7, KRUISSTEEN, { krimp: 0.25 });
  m.in(opPlek(0, 2.65, 0), () => m.rond([[0.03, 0], [0.12, 0.14], [0.02, 0.3]], 6, GOUD));
}

/** Vier donkere, slanke schoorstenen met een brede dekplaat en een gekruld smeedijzeren kroontje. */
export function bouwSchoorstenen(m: Metselaar, fijn: boolean) {
  for (const [x, z] of SCHOORSTENEN) {
    const top = SCHOORSTEEN_TOP - 1.3;
    blok(m, [x - 0.6, 14.4, z - 0.42], [x + 0.6, top - 0.3, z + 0.42], ZWARTE_STEEN);
    blok(m, [x - 0.92, top - 0.3, z - 0.7], [x + 0.92, top, z + 0.7], LIJSTSTEEN, LOOD);
    if (!fijn) continue;
    blok(m, [x - 0.74, top - 0.62, z - 0.55], [x + 0.74, top - 0.3, z + 0.55], ZWARTE_STEEN);
    m.in(opPlek(x, top, z), () => {
      staaf(m, [0, 0, 0], [0, 1.25, 0], 0.035, 0.015, SMEEDIJZER, 5);
      for (const kant of [-1, 1]) krul(m, kant * 0.42, 0.42, 0.36, kant, SMEEDIJZER);
    });
  }
}
