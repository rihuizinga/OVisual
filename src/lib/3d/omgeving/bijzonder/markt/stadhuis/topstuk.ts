import { DOF_GOUD, GOUD, GRIJZE_STEEN, KRUISSTEEN, LIJSTSTEEN, ROOD, STEEN_BOVEN, WIT } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { kroonlijst, profiel } from '../vorm/profiel';
import { krul, omlijsting, schelp, tegenDeKlok, wapen } from '../vorm/sieraad';
import { standbeeld } from '../vorm/standbeeld';
import type { Stap } from '../vorm/stap';
import type { Punt2 } from '../vorm/typen';
import { blok, boog, opPlek, plaat, wand } from '../vorm/vormen';
import { GOOT } from './maten';

/** Het middenstuk loopt van de gevel tot hier; breedte en top komen uit de hoogtekaart. */
const [HALF, SCHOUDER, KAP, TOP] = [3.3, 12.9, 15.3, 18.9];
const LIJF = 2.45;
/** Halve breedte van het bovenste stuk, met het wapen. */
const BOVEN_HALF = 1.05;
/** Gebogen fronton boven de drie vakken. */
const FRONTON: readonly Punt2[] = Array.from({ length: 9 }, (_, i) => {
  const deel = i / 4 - 1;
  return [-deel * (LIJF + 0.2), KAP + 0.45 + 0.8 * (1 - deel * deel)];
});
const OMTREK: readonly Punt2[] = [
  [-HALF, GOOT], [HALF, GOOT], [HALF, SCHOUDER], [LIJF + 0.25, SCHOUDER + 0.35], [LIJF, SCHOUDER + 1], [LIJF, KAP + 0.45],
  ...FRONTON.slice(1, -1),
  [-LIJF, KAP + 0.45], [-LIJF, SCHOUDER + 1], [-LIJF - 0.25, SCHOUDER + 0.35], [-HALF, SCHOUDER],
];
const [VOOR, NIS_Y] = [0.3, 12.75];

/** Middentop in twee lagen: drie vakken met zuilen onder een gebogen lijst, en daarop een kleiner stuk met het wapen. */
export function bouwMiddentop(m: Metselaar, fijn: boolean) {
  const nis = boog(0, NIS_Y, 1.5, 2.35, false);
  m.in(opPlek(0, 0, VOOR), () => wand(m, OMTREK, [{ omtrek: nis, diep: 0.45, vulling: LIJSTSTEEN }], STEEN_BOVEN));
  plaat(m, OMTREK, -0.75, -0.25, GRIJZE_STEEN, true);
  randen(m);
  profiel(m, kroonlijst(KAP, 0.45, 0.45), -LIJF - 0.25, LIJF + 0.25, LIJSTSTEEN, VOOR);
  bekroning(m, fijn);
  if (!fijn) return;
  vakken(m);
  plaat(m, omlijsting(nis, 0.16), VOOR, VOOR + 0.14, DOF_GOUD);
  boogrand(m);
  for (const kant of [-1, 1]) m.in(opPlek(0, 0, VOOR), () => {
    krul(m, kant * 2.85, SCHOUDER + 0.42, 0.42, -kant, KRUISSTEEN);
    krul(m, kant * 1.75, KAP + 0.72, 0.2, kant, DOF_GOUD);
  });
}

/** Voet, vier zuilen en in de zijvakken een klein wapen met een schelp eronder. */
function vakken(m: Metselaar) {
  blok(m, [-HALF - 0.05, 12.35, VOOR], [HALF + 0.05, 12.7, VOOR + 0.34], LIJSTSTEEN);
  blok(m, [-0.8, 12.5, VOOR], [0.8, NIS_Y, VOOR + 0.6], KRUISSTEEN);
  for (const x of [-2.2, -1.02, 1.02, 2.2]) {
    m.in(opPlek(x, 12.7, VOOR + 0.17), () => {
      m.rond([[0.21, 0], [0.21, 0.14], [0.15, 0.22], [0.13, 2.2], [0.22, 2.34], [0.22, 2.6]], 8, KRUISSTEEN);
    });
  }
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * 1.61, 13.55, VOOR), () => wapen(m, 0.56, WIT, DOF_GOUD));
    m.in(opPlek(kant * 1.61, 12.85, VOOR), () => schelp(m, 0.34, 0.12, DOF_GOUD, 7));
  }
}

/** Lijst die met de boog van het fronton meeloopt. */
function boogrand(m: Metselaar) {
  FRONTON.slice(1).forEach(([ax, ay], i) => {
    const [bx, by] = FRONTON[i]!;
    plaat(m, tegenDeKlok([[ax, ay - 0.22], [bx, by - 0.22], [bx, by + 0.08], [ax, ay + 0.08]]), VOOR - 0.6, VOOR + 0.4, LIJSTSTEEN, true);
  });
}

/** Tweede laag: een kleiner stuk met een ronde top, en daarop het schild met de rode leeuw en een gouden kroon. */
function bekroning(m: Metselaar, fijn: boolean) {
  const voet = KAP + 1.05;
  const stuk = boog(0, voet, BOVEN_HALF * 2, TOP - voet, false, fijn ? 6 : 2);
  blok(m, [-1.35, voet - 0.35, -0.25], [1.35, voet + 0.14, VOOR + 0.2], LIJSTSTEEN);
  plaat(m, stuk, -0.25, 0.12, STEEN_BOVEN, true);
  m.in(opPlek(0, voet + 0.3, 0.12), () => wapen(m, 1.02, WIT, GOUD, ROOD));
  if (!fijn) return;
  plaat(m, omlijsting(stuk, 0.13), -0.25, 0.26, LIJSTSTEEN, true);
  m.in(opPlek(0, TOP + 0.08, 0), () => m.rond([[0.1, 0], [0.18, 0.16], [0.06, 0.34], [0.01, 0.7]], 6, GOUD));
  for (const kant of [-1, 1]) krul(m, kant * 1.42, voet + 0.52, 0.36, -kant, KRUISSTEEN);
}

/** Zijkanten tussen de voorkant en de rug. */
function randen(m: Metselaar) {
  OMTREK.forEach(([ax, ay], i) => {
    const [bx, by] = OMTREK[(i + 1) % OMTREK.length]!;
    if (Math.max(ay, by) > GOOT) m.vlak([[ax, ay, VOOR], [ax, ay, -0.25], [bx, by, -0.25], [bx, by, VOOR]], LIJSTSTEEN);
  });
}

/** Vrouwe Justitia, met een verguld zwaard en een vergulde weegschaal. */
const vrouwe = standbeeld('justitia', opPlek(0, NIS_Y, 0.5), WIT, GOUD);
export const bouwJustitia: Stap = (m, fijn) => fijn && vrouwe(m, fijn);
