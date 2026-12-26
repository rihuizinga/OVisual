import { GRIJZE_STEEN, LEI, LICHTE_STEEN, LOOD, ROOM, SMEEDIJZER, WIT } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Plek3, Punt2 } from '../vorm/typen';
import { blok, opPlek, plaat, rechthoek, wand } from '../vorm/vormen';
import { DIEP, GOOT, HALF, HOF, NOK, NOK_EIND, NOK_X, NOK_Z, RAMEN, ZIJTOP } from './maten';

/** Spiegelt een vlak naar de andere kant, met de hoeken weer de goede kant op. */
const spiegel = (vlak: readonly Plek3[]) => vlak.map(([x, y, z]): Plek3 => [-x, y, z]).reverse();

/** Steile schilddaken op drie vleugels rond de binnenplaats. */
export function bouwDak(m: Metselaar, fijn: boolean) {
  const [g, n, r] = [GOOT, NOK, HOF.rand];
  const voor: Plek3[][] = [
    [[-HALF, g, 0], [HALF, g, 0], [NOK_X, n, NOK_Z], [-NOK_X, n, NOK_Z]],
    [[HOF.half, r, HOF.voor], [-HOF.half, r, HOF.voor], [-NOK_X, n, NOK_Z], [NOK_X, n, NOK_Z]],
  ];
  const zij: Plek3[][] = [
    [[HALF, g, 0], [HALF, g, -DIEP], [NOK_X, n, NOK_EIND], [NOK_X, n, NOK_Z]],
    [[HALF, g, -DIEP], [HOF.half, r, -DIEP], [NOK_X, n, NOK_EIND]],
    [[HOF.half, r, -DIEP], [HOF.half, r, HOF.voor], [NOK_X, n, NOK_Z], [NOK_X, n, NOK_EIND]],
  ];
  for (const vlak of [...voor, ...zij, ...zij.map(spiegel)]) m.vlak(vlak, LEI);
  const [h, y] = [HOF.half, HOF.hoogte];
  m.vlak([[-h, y, HOF.voor], [h, y, HOF.voor], [h, y, -DIEP], [-h, y, -DIEP]], LOOD);
  // Muren onder de dakrand, rond de binnenplaats en aan de achterkant.
  m.vlak([[h, y, HOF.voor], [-h, y, HOF.voor], [-h, r, HOF.voor], [h, r, HOF.voor]], GRIJZE_STEEN);
  for (const kant of [1, -1]) {
    const muur: Plek3[] = [[h, y, -DIEP], [h, y, HOF.voor], [h, r, HOF.voor], [h, r, -DIEP]];
    m.vlak(kant > 0 ? muur : spiegel(muur), GRIJZE_STEEN);
  }
  const rug: Punt2[] = [[-HALF, 0], [HALF, 0], [HALF, g], [h, r], [h, y], [-h, y], [-h, r], [-HALF, g]];
  m.in(opPlek(0, 0, -DIEP, 180), () => wand(m, rug, [], GRIJZE_STEEN));
  for (const kant of [1, -1]) zijtop(m, kant);
  dakkapellen(m, fijn);
}

/** Topgevel midden in de zijgevel, met een eigen dak tot aan de nok. */
function zijtop(m: Metselaar, kant: number) {
  const { half, nok } = ZIJTOP;
  m.in(opPlek(kant * HALF, 0, ZIJTOP.z, kant * 90), () => {
    const trap: Punt2[] = [[half, GOOT], [half, 13.6], [1.3, 13.6], [1.3, 15.2], [0.7, 15.2], [0.7, 16.8], [0.25, 16.8], [0.25, 17.7]];
    plaat(m, [...trap, ...[...trap].reverse().map(([x, y]): Punt2 => [-x, y])], -0.4, 0.25, LICHTE_STEEN, true);
    const diep = -(HALF - NOK_X);
    m.vlak([[half, GOOT, -0.2], [half, GOOT, diep], [0, nok, diep], [0, nok, -0.2]], LEI);
    m.vlak([[-half, GOOT, diep], [-half, GOOT, -0.2], [0, nok, -0.2], [0, nok, diep]], LEI);
  });
}

/** Kleine dakkapellen met zwart-witte luikjes, in twee rijen boven de ramen. */
function dakkapellen(m: Metselaar, fijn: boolean) {
  const helling = (NOK - GOOT) / -NOK_Z;
  const kapel = (x: number, terug: number) => m.in(opPlek(x, GOOT + terug * helling, -terug), () => {
    blok(m, [-0.42, -0.1, -0.9], [0.42, 0.85, 0.1], ROOM, LEI);
    plaat(m, [[-0.58, 0.85], [0.58, 0.85], [0, 1.45]], -1, 0.2, LEI);
    if (!fijn) return;
    for (let i = 0; i < 4; i++) plaat(m, rechthoek(-0.255 + i * 0.17, 0.1, 0.17, 0.62), 0.1, 0.13, i % 2 ? WIT : SMEEDIJZER);
  });
  for (const { x } of RAMEN.slice(1)) for (const kant of [1, -1]) kapel(kant * x, 0.95);
  if (fijn) for (const x of [-8.35, 8.35, -4.6, 4.6]) kapel(x, 2.5);
  if (fijn) for (const kant of [1, -1]) m.in(opPlek(kant * HALF, 0, -DIEP / 2, kant * 90), () => {
    for (const x of [-9, -5.2, 5.2, 9]) kapel(x, 0.95);
  });
}
