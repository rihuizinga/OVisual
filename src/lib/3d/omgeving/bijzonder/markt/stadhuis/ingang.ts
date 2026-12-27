import {
  DEUR, DEURPANEEL, GOUD, KRUISSTEEN as LICHTE_STEEN, LIJSTSTEEN, OPSCHRIFT, ROOD, RUITJES, SMEEDIJZER, STEEN_BOVEN, WIT,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { kroonlijst, profiel } from '../vorm/profiel';
import { omlijsting, schelp, wapen } from '../vorm/sieraad';
import { blok, boog, opPlek, plaat, plaatje } from '../vorm/vormen';
import { DEUREN } from './maten';

/** Dubbele deur met panelen, een bovenlicht en een lijst van lichte steen eromheen. */
function deur(m: Metselaar, { y, breed, hoog, diep }: (typeof DEUREN)[number]) {
  const boven = y + hoog - breed / 2;
  plaat(m, omlijsting(boog(0, y, breed, hoog, false, 8), 0.26), 0, 0.16, LICHTE_STEEN);
  blok(m, [-0.16, y + hoog - 0.05, 0], [0.16, y + hoog + 0.42, 0.26], LICHTE_STEEN);
  plaat(m, boog(0, boven, breed - 0.12, breed / 2 - 0.06, false, 6), -diep, 0.05 - diep, RUITJES);
  blok(m, [-breed / 2, boven - 0.09, -diep], [breed / 2, boven + 0.05, 0.13 - diep], DEURPANEEL);
  blok(m, [-0.05, y, -diep], [0.05, boven, 0.1 - diep], DEURPANEEL);
  const [vak, rij] = [breed / 2 - 0.05, (boven - 0.1 - y) / 3];
  for (const kant of [-1, 1]) for (let i = 0; i < 3; i++) {
    const midden = kant * (0.05 + vak / 2);
    blok(m, [midden - vak * 0.36, y + rij * (i + 0.14), -diep], [midden + vak * 0.36, y + rij * (i + 0.86), 0.06 - diep], DEUR, DEURPANEEL);
  }
  blok(m, [0.08, y + 1.05, 0.05 - diep], [0.14, y + 1.25, 0.15 - diep], SMEEDIJZER);
}

/** Witte balusters met een leuning rond het balkon. */
function balkon(m: Metselaar) {
  blok(m, [-1.95, 4.3, 0], [1.95, 4.5, 1.7], LICHTE_STEEN);
  blok(m, [-1.85, 4.1, 0], [1.85, 4.3, 1.58], LICHTE_STEEN);
  const rij = (aantal: number, plek: (deel: number) => readonly [number, number]) => {
    for (let i = 0; i < aantal; i++) {
      const [x, z] = plek(i / (aantal - 1));
      m.laag('ver', () => plaatje(m, x, 0.075, 4.5, 5.22, z, WIT));
      m.laag('klein', () => m.in(opPlek(x, 4.5, z), () => {
        m.rond([[0.08, 0], [0.05, 0.1], [0.1, 0.32], [0.04, 0.62], [0.08, 0.72]], 6, WIT);
      }));
    }
  };
  rij(15, (deel) => [-1.75 + 3.5 * deel, 1.55]);
  for (const kant of [-1, 1]) rij(6, (deel) => [kant * 1.8, 0.2 + 1.1 * deel]);
  blok(m, [-1.95, 5.22, 1.42], [1.95, 5.36, 1.68], WIT);
  for (const kant of [-1, 1]) blok(m, [kant * 1.8 - 0.13, 5.22, 0], [kant * 1.8 + 0.13, 5.36, 1.5], WIT);
}

/** Bordes met treden, zuilen onder het balkon en twee boogdeuren met een vergulde schelp erboven. */
export function bouwIngang(m: Metselaar, fijn: boolean) {
  blok(m, [-1.9, 0, 0], [1.9, 0.95, 1.7], LICHTE_STEEN);
  if (!fijn) return;
  for (let trede = 1; trede < 6; trede++) {
    blok(m, [-1.9, 0, 1.7], [1.9, 0.95 - trede * 0.16, 1.7 + trede * 0.3], LICHTE_STEEN);
  }
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * 1.62, 0.95, 1.35), () => {
      m.rond([[0.26, 0], [0.26, 0.2], [0.18, 0.28], [0.17, 2.8], [0.27, 2.95], [0.27, 3.15]], 10, LICHTE_STEEN);
    });
  }
  balkon(m);
  for (const maat of DEUREN) deur(m, maat);
  // Fronton boven de balkondeur, een klein wapen en een regel gouden letters over de lijst.
  profiel(m, kroonlijst(8.78, 0.3, 0.4), -1.25, 1.25, LIJSTSTEEN);
  plaat(m, [[-1.2, 9.08], [1.2, 9.08], [0, 9.66]], 0, 0.34, STEEN_BOVEN);
  m.in(opPlek(0, 9.12, 0.34), () => schelp(m, 0.3, 0.1, GOUD, 7));
  m.in(opPlek(0, 9.82, 0.02), () => wapen(m, 0.5, WIT, GOUD, ROOD));
  m.vlak([[-1.05, 10.84, 0.18], [1.05, 10.84, 0.18], [1.05, 11.16, 0.18], [-1.05, 11.16, 0.18]], OPSCHRIFT, undefined, [0, 11, 0]);
}
