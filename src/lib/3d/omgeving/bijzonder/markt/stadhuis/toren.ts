import { GALMBORD, GOUD, LEI, LICHTE_STEEN, SMEEDIJZER, TORENSTEEN, WIJZERPLAAT } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Gat } from '../vorm/typen';
import { blok, boog, opPlek, plaat, rechthoek, schijf, veelhoek, wand, zuil } from '../vorm/vormen';
import { TOREN } from './maten';

const { half, muur, spits, wijzer, hoektoren, dakkapel } = TOREN;

/** De Steen, het oudste deel: vier gelijke zijden met galmgaten, een leien spits en vier wijzerplaten. */
export function bouwToren(m: Metselaar, fijn: boolean) {
  m.in(opPlek(TOREN.x, 0, TOREN.z), () => {
    for (const graden of [0, 90, 180, 270]) m.in(opPlek(0, 0, 0, graden), () => zijde(m, fijn));
    zuil(m, veelhoek(4, half + 0.1), muur, spits, LEI, { krimp: 0 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) hoektorentje(m, x * (half - 0.55), z * (half - 0.55));
    m.in(opPlek(0, spits - 0.5, 0), () => {
      m.rond([[0.12, 0], [0.12, 0.5], [0.42, 0.85], [0.42, 1.15], [0.1, 1.5], [0.05, wijzer - spits]], fijn ? 10 : 6, GOUD);
      if (fijn) plaat(m, [[0, 3], [0.9, 3.1], [0.9, 3.4], [0, 3.5]], -0.02, 0.02, GOUD, true);
    });
  });
}

function zijde(m: Metselaar, fijn: boolean) {
  const gaten: Gat[] = [-1.75, 1.75].map((x) => ({ omtrek: boog(x, 22.6, 1.7, 6, true), diep: 0.6, vulling: GALMBORD }));
  m.in(opPlek(0, 0, half), () => {
    wand(m, rechthoek(0, 10, half * 2, muur - 10), gaten, TORENSTEEN);
    for (const y of [21.3, 30.4]) blok(m, [-half - 0.18, y, 0], [half + 0.18, y + 0.35, 0.18], LICHTE_STEEN);
    if (!fijn) return;
    for (const x of [-1.75, 1.75]) blok(m, [x - 0.08, 22.6, -0.55], [x + 0.08, 28.4, -0.2], LICHTE_STEEN);
    for (const x of [-half + 0.35, half - 0.35]) blok(m, [x - 0.35, 10, 0], [x + 0.35, 30.4, 0.12], TORENSTEEN);
  });
  // Dakkapel met de wijzerplaat, midden op elke zijde van de spits.
  m.in(opPlek(0, muur, half - 0.35), () => {
    const top = dakkapel - muur;
    plaat(m, [[-1.35, 0], [1.35, 0], [1.35, top - 2], [0, top], [-1.35, top - 2]], -2.4, 0, LEI);
    m.in(opPlek(0, 2, 0.06), () => schijf(m, 1.2, WIJZERPLAAT));
  });
}

function hoektorentje(m: Metselaar, x: number, z: number) {
  m.in(opPlek(x, 0, z), () => {
    zuil(m, veelhoek(8, 0.62), muur - 1, muur + 1.3, TORENSTEEN);
    zuil(m, veelhoek(8, 0.78), muur + 1.3, hoektoren, LEI, { krimp: 0 });
    m.in(opPlek(0, hoektoren - 0.1, 0), () => m.rond([[0.03, 0], [0.09, 0.15], [0.02, 0.6]], 5, SMEEDIJZER));
  });
}
