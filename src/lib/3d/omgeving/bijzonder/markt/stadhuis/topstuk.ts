import { DOF_GOUD, GOUD, GRIJZE_STEEN, KRUISSTEEN, LIJSTSTEEN, ROOD, STEEN_BOVEN, WIT } from '../kleuren';
import { figuur } from '../vorm/figuur';
import type { Metselaar } from '../vorm/metselaar';
import { kroonlijst, profiel } from '../vorm/profiel';
import { krul, omlijsting, schelp, staaf, tegenDeKlok, wapen } from '../vorm/sieraad';
import type { Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat, wand } from '../vorm/vormen';
import { GOOT } from './maten';

/** Het middenstuk loopt van de gevel tot hier; breedte en top komen uit de hoogtekaart. */
const [HALF, SCHOUDER, KAP, TOP] = [3.3, 12.9, 15.3, 18.9];
const LIJF = 2.75;
/** Gebogen fronton boven de drie vakken. */
const FRONTON: readonly Punt2[] = Array.from({ length: 9 }, (_, i) => {
  const deel = i / 4 - 1;
  return [-deel * (LIJF + 0.2), KAP + 0.45 + 1.35 * (1 - deel * deel)];
});
const OMTREK: readonly Punt2[] = [
  [-HALF, GOOT], [HALF, GOOT], [HALF, SCHOUDER], [LIJF + 0.25, SCHOUDER + 0.35], [LIJF, SCHOUDER + 1], [LIJF, KAP + 0.45],
  ...FRONTON.slice(1, -1),
  [-LIJF, KAP + 0.45], [-LIJF, SCHOUDER + 1], [-LIJF - 0.25, SCHOUDER + 0.35], [-HALF, SCHOUDER],
];
const [VOOR, NIS_Y] = [0.3, 12.75];

/** Brede middentop: drie vakken met zuilen, Vrouwe Justitia ervoor en bovenop het wapen met de rode leeuw. */
export function bouwMiddentop(m: Metselaar, fijn: boolean) {
  const nis = boog(0, NIS_Y, 1.3, 2.45, false);
  m.in(opPlek(0, 0, VOOR), () => wand(m, OMTREK, [{ omtrek: nis, diep: 0.45, vulling: LIJSTSTEEN }], STEEN_BOVEN));
  plaat(m, OMTREK, -0.75, -0.25, GRIJZE_STEEN, true);
  randen(m);
  profiel(m, kroonlijst(KAP, 0.45, 0.45), -LIJF - 0.25, LIJF + 0.25, LIJSTSTEEN, VOOR);
  bekroning(m);
  if (!fijn) return;
  vakken(m);
  plaat(m, omlijsting(nis, 0.16), VOOR, VOOR + 0.14, DOF_GOUD);
  m.in(opPlek(0, NIS_Y, 0.42), () => justitia(m));
  boogrand(m);
  for (const kant of [-1, 1]) m.in(opPlek(0, 0, VOOR), () => {
    krul(m, kant * 3, SCHOUDER + 0.42, 0.42, -kant, KRUISSTEEN);
    krul(m, kant * 1.95, KAP + 0.95, 0.32, kant, DOF_GOUD);
  });
}

/** Voet, vier zuilen en in de zijvakken een klein wapen met een schelp eronder. */
function vakken(m: Metselaar) {
  blok(m, [-HALF - 0.05, 12.35, VOOR], [HALF + 0.05, 12.7, VOOR + 0.34], LIJSTSTEEN);
  blok(m, [-0.8, 12.5, VOOR], [0.8, NIS_Y, VOOR + 0.6], KRUISSTEEN);
  for (const x of [-2.45, -1.02, 1.02, 2.45]) {
    m.in(opPlek(x, 12.7, VOOR + 0.17), () => {
      m.rond([[0.21, 0], [0.21, 0.14], [0.15, 0.22], [0.13, 2.2], [0.22, 2.34], [0.22, 2.6]], 8, KRUISSTEEN);
    });
  }
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * 1.73, 13.55, VOOR), () => wapen(m, 0.62, WIT, DOF_GOUD));
    m.in(opPlek(kant * 1.73, 12.85, VOOR), () => schelp(m, 0.34, 0.12, DOF_GOUD, 7));
  }
}

/** Lijst die met de boog van het fronton meeloopt. */
function boogrand(m: Metselaar) {
  FRONTON.slice(1).forEach(([ax, ay], i) => {
    const [bx, by] = FRONTON[i]!;
    plaat(m, tegenDeKlok([[ax, ay - 0.22], [bx, by - 0.22], [bx, by + 0.08], [ax, ay + 0.08]]), VOOR - 0.6, VOOR + 0.4, LIJSTSTEEN, true);
  });
}

/** Wit schild met de rode leeuw en een gouden kroon, tussen twee krullen. */
function bekroning(m: Metselaar) {
  const voet = KAP + 1.65;
  blok(m, [-0.95, voet - 0.4, -0.25], [0.95, voet + 0.12, VOOR + 0.2], LIJSTSTEEN);
  plaat(m, [[-0.75, voet], [0.75, voet], [0.62, TOP - 0.55], [-0.62, TOP - 0.55]], -0.2, 0.1, KRUISSTEEN, true);
  m.in(opPlek(0, voet + 0.12, 0.12), () => wapen(m, 1.05, WIT, GOUD, ROOD));
  m.in(opPlek(0, 0, 0), () => [-1, 1].forEach((kant) => krul(m, kant * 1.02, voet + 0.5, 0.36, -kant, KRUISSTEEN)));
}

/** Zijkanten tussen de voorkant en de rug. */
function randen(m: Metselaar) {
  OMTREK.forEach(([ax, ay], i) => {
    const [bx, by] = OMTREK[(i + 1) % OMTREK.length]!;
    if (Math.max(ay, by) > GOOT) m.vlak([[ax, ay, VOOR], [ax, ay, -0.25], [bx, by, -0.25], [bx, by, VOOR]], LIJSTSTEEN);
  });
}

/** Vrouwe Justitia met zwaard en weegschaal. */
function justitia(m: Metselaar) {
  figuur(m, {
    verf: WIT,
    hoog: 2.05,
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
