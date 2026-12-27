import {
  DUISTER, GOUD, GRIJZE_STEEN, KLANKBORD, KLOKBRONS, LIJSTSTEEN, SMEEDIJZER, TORENLEI as LEI,
  TORENVOET, TOREN_RUW, ZWARTE_KLOK,
} from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { kroonlijst, profiel } from '../vorm/profiel';
import { omlijsting } from '../vorm/sieraad';
import type { Gat, Plek3, Punt2 } from '../vorm/typen';
import { boog, opPlek, plaat, rechthoek, schijf, veelhoek, wand, zuil } from '../vorm/vormen';
import { TOREN } from './maten';

/** Tot hier loopt de bredere, bruingrijze voet. */
const VOET = 21.3;
/** Onderkant en diepte van de openingen waar de klokken hangen. */
const [GALM_Y, DIEPTE] = [22.6, 1.45];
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
  const openingen = graden === 0 ? [[-1.35, 2.5, 6.4], [2.25, 1.1, 5.6]] as const : [[-1.75, 1.6, 6], [1.75, 1.6, 6]] as const;
  const gaten = openingen.map(([x, breed, hoog]): Gat => ({ omtrek: boog(x, GALM_Y, breed, hoog, true), diep: DIEPTE, vulling: DUISTER }));
  m.in(opPlek(0, 0, half + 0.3), () => {
    const velden = [-2.9, 0, 2.9].map((x): Gat => ({ omtrek: boog(x, 14, 2, 6.2, true, 2), diep: 0.3, vulling: TORENVOET }));
    wand(m, rechthoek(0, 10, half * 2 + 0.6, VOET - 10), velden, TORENVOET);
  });
  m.in(opPlek(0, 0, half), () => {
    wand(m, rechthoek(0, VOET, half * 2, muur - VOET), gaten, TOREN_RUW);
    profiel(m, [[0, VOET - 0.4], [0.5, VOET - 0.2], [0.5, VOET], [0, VOET + 0.35]], -half - 0.5, half + 0.5, GRIJZE_STEEN);
    profiel(m, kroonlijst(muur - 0.55, 0.6, 0.34), -half - 0.34, half + 0.34, GRIJZE_STEEN);
    if (!fijn) return;
    for (const { omtrek } of gaten) plaat(m, omlijsting(omtrek, 0.2), 0, 0.1, GRIJZE_STEEN);
    for (const [x, breed] of openingen) galm(m, x, breed);
    // Smalle spleten in de muur, zoals in een oude vesting.
    for (const [x, y] of [[-3.5, 24.5], [0.75, 29], [3.5, 28.6]] as const) plaat(m, rechthoek(x, y, 0.16, 1), 0.02, 0.02, SMEEDIJZER);
  });
  klok(m);
}

const KLOK: readonly Punt2[] = [[0.01, 0.05], [1, 0], [0.88, 0.16], [0.62, 0.8], [0.5, 1.4], [0.1, 1.6]];

/** Een klok in de opening, met schuine klankborden ervoor die ver genoeg uit elkaar zitten om hem te zien. */
function galm(m: Metselaar, x: number, breed: number) {
  const klokmaat = breed * 0.27;
  const omtrek = KLOK.map(([uit, y]): Punt2 => [uit * klokmaat, y * klokmaat]);
  m.in(opPlek(x, GALM_Y + 2.75, -0.73), () => m.rond(omtrek, 8, KLOKBRONS));
  for (let i = 0; i < 4; i++) {
    const [a, b, y] = [x - breed / 2, x + breed / 2, GALM_Y + 0.15 + i * 0.62];
    const bord: Plek3[] = [[a, y, -0.08], [b, y, -0.08], [b, y + 0.34, -0.42], [a, y + 0.34, -0.42]];
    // Van de Markt kijk je er van onderen tegenaan.
    m.vlak(bord, KLANKBORD);
    m.vlak(bord.reverse(), KLANKBORD);
  }
}

/** Klein dakhuisje met de wijzerplaat, midden op elke zijde van de steile spits. */
function klok(m: Metselaar) {
  m.in(opPlek(0, muur, half - 0.05), () => {
    const [breed, goot, top] = [1.22, 2.7, dakkapel - muur - 1];
    plaat(m, [[-breed, 0], [breed, 0], [breed, goot], [0, top], [-breed, goot]], -3.1, 0, LIJSTSTEEN);
    for (const kant of [-1, 1]) {
      const [u, g] = [kant * (breed + 0.18), goot - 0.1];
      const dak = [[0, top + 0.12, 0.14], [0, top + 0.12, -3.3], [u, g, -3.3], [u, g, 0.14]] as const;
      m.vlak(kant > 0 ? [...dak].reverse() : dak, LEI);
      m.vlak(kant > 0 ? dak : [...dak].reverse(), LIJSTSTEEN);
    }
    m.in(opPlek(0, 1.5, 0.06), () => schijf(m, 1.08, ZWARTE_KLOK));
    m.in(opPlek(0, top + 0.05, -0.1), () => m.rond([[0.04, 0], [0.12, 0.18], [0.02, 0.6]], 6, GOUD));
  });
}

function hoektorentje(m: Metselaar, x: number, z: number) {
  m.in(opPlek(x, 0, z), () => {
    zuil(m, veelhoek(8, 0.62), muur - 1, muur + 1.3, TOREN_RUW);
    zuil(m, veelhoek(8, 0.78), muur + 1.3, hoektoren, LEI, { krimp: 0 });
    m.in(opPlek(0, hoektoren - 0.1, 0), () => m.rond([[0.03, 0], [0.09, 0.15], [0.02, 0.6]], 5, SMEEDIJZER));
  });
}
