import {
  GALMBORD, GOUD, KRUISSTEEN, LICHTE_KLOK, LICHTE_STEEN, SMEEDIJZER, TORENLEI as LEI, TORENVOET, TOREN_RUW, WIT,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { kroonlijst, profiel } from '../vorm/profiel';
import { omlijsting } from '../vorm/sieraad';
import type { Gat } from '../vorm/typen';
import { boog, opPlek, plaat, rechthoek, schijf, veelhoek, wand, zuil } from '../vorm/vormen';
import { TOREN } from './maten';

/** Tot hier loopt de bredere, bruingrijze voet. */
const VOET = 21.3;
const { half, muur, spits, wijzer, hoektoren, dakkapel } = TOREN;

/** De Steen, het oudste deel: vier gelijke zijden met galmgaten, een leien spits en vier wijzerplaten. */
export function bouwToren(m: Metselaar, fijn: boolean) {
  m.in(opPlek(TOREN.x, 0, TOREN.z), () => {
    for (const graden of [0, 90, 180, 270]) m.in(opPlek(0, 0, 0, graden), () => zijde(m, graden, fijn));
    zuil(m, veelhoek(4, half + 0.1), muur, spits, LEI, { krimp: 0 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) hoektorentje(m, x * (half - 0.55), z * (half - 0.55));
    m.in(opPlek(0, spits - 0.5, 0), () => {
      m.rond([[0.12, 0], [0.12, 0.5], [0.42, 0.85], [0.42, 1.15], [0.1, 1.5], [0.05, wijzer - spits]], fijn ? 10 : 6, GOUD);
      if (fijn) plaat(m, [[0, 3], [0.9, 3.1], [0.9, 3.4], [0, 3.5]], -0.02, 0.02, GOUD, true);
    });
  });
}

/** Boogvelden in de bredere voet, en daarboven ruwe steen met galmgaten; aan de Markt een breed en een smal gat. */
function zijde(m: Metselaar, graden: number, fijn: boolean) {
  const galm = (x: number, breed: number, hoog: number): Gat =>
    ({ omtrek: boog(x, 22.6, breed, hoog, true), diep: 0.7, vulling: GALMBORD });
  const gaten = graden === 0 ? [galm(-1.35, 2.5, 6.4), galm(2.25, 1.1, 5.6)] : [galm(-1.75, 1.6, 6), galm(1.75, 1.6, 6)];
  m.in(opPlek(0, 0, half + 0.3), () => {
    const velden = [-2.9, 0, 2.9].map((x): Gat => ({ omtrek: boog(x, 14, 2, 6.2, true, fijn ? 5 : 2), diep: 0.3, vulling: TORENVOET }));
    wand(m, rechthoek(0, 10, half * 2 + 0.6, VOET - 10), velden, TORENVOET);
  });
  m.in(opPlek(0, 0, half), () => {
    wand(m, rechthoek(0, VOET, half * 2, muur - VOET), gaten, TOREN_RUW);
    profiel(m, [[0, VOET - 0.4], [0.5, VOET - 0.2], [0.5, VOET], [0, VOET + 0.35]], -half - 0.5, half + 0.5, LICHTE_STEEN);
    profiel(m, kroonlijst(muur - 0.75, 0.8, 0.5), -half - 0.5, half + 0.5, WIT);
    if (!fijn) return;
    for (const { omtrek } of gaten) plaat(m, omlijsting(omtrek, 0.2), 0, 0.1, KRUISSTEEN);
    // Smalle spleten in de muur, zoals in een oude vesting.
    for (const [x, y] of [[-3.5, 24.5], [0.75, 29], [3.5, 28.6]] as const) plaat(m, rechthoek(x, y, 0.16, 1), 0.02, 0.02, SMEEDIJZER);
  });
  klok(m);
}

/** Witte stenen dakkapel met een punt, midden op elke zijde van de spits. */
function klok(m: Metselaar) {
  m.in(opPlek(0, muur, half - 0.35), () => {
    const top = dakkapel - muur;
    plaat(m, [[-1.5, 0], [1.5, 0], [1.5, top - 1.7], [0, top], [-1.5, top - 1.7]], -2.4, 0, KRUISSTEEN);
    m.in(opPlek(0, 2.05, 0.06), () => schijf(m, 1.3, LICHTE_KLOK));
    m.in(opPlek(0, top - 0.1, -0.2), () => m.rond([[0.04, 0], [0.14, 0.2], [0.02, 0.75]], 6, GOUD));
  });
}

function hoektorentje(m: Metselaar, x: number, z: number) {
  m.in(opPlek(x, 0, z), () => {
    zuil(m, veelhoek(8, 0.62), muur - 1, muur + 1.3, TOREN_RUW);
    zuil(m, veelhoek(8, 0.78), muur + 1.3, hoektoren, LEI, { krimp: 0 });
    m.in(opPlek(0, hoektoren - 0.1, 0), () => m.rond([[0.03, 0], [0.09, 0.15], [0.02, 0.6]], 5, SMEEDIJZER));
  });
}
