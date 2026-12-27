import type { Metselaar } from '../markt/vorm/metselaar';
import { kroonlijst, profiel } from '../markt/vorm/profiel';
import { omlijsting } from '../markt/vorm/sieraad';
import type { Gat, Punt2 } from '../markt/vorm/typen';
import { boog, opMuur, plaat, rechthoek } from '../markt/vorm/vormen';
import { glas, KOZIJN, ZANDSTEEN } from './kleuren';

/** Raam in een muur: midden, onderkant en maat. `kop` is wat erboven zit. */
export interface Venster {
  x: number;
  y: number;
  breed: number;
  hoog: number;
  rond?: boolean;
  kop?: 'lijst' | 'fronton';
}

/** Zo diep ligt het glas achter de muur, en zo breed is de natuurstenen rand. */
const [NEG, RAND] = [0.42, 0.2];

export const omtrekVan = ({ x, y, breed, hoog, rond }: Venster, stappen = 7): Punt2[] =>
  (rond ? boog(x, y, breed, hoog, false, stappen) : rechthoek(x, y, breed, hoog));

export const gatVan = (venster: Venster): Gat =>
  ({ omtrek: omtrekVan(venster), diep: NEG, vulling: glas(venster.x, venster.y), dag: ZANDSTEEN });

/** Rand, vensterbank, sluitsteen, en het houten kozijn in de opening. */
export function omlijst(m: Metselaar, venster: Venster, fijn: boolean) {
  const { x, y, breed, hoog, rond, kop } = venster;
  const half = breed / 2;
  const omtrek = omtrekVan(venster);
  plaat(m, omlijsting(omtrek, RAND), 0, 0.1, ZANDSTEEN);
  if (!fijn) return;
  opMuur(m, [x - half - 0.32, y - 0.2, 0], [x + half + 0.32, y, 0.22], ZANDSTEEN);
  const top = y + hoog;
  if (kop) profiel(m, kroonlijst(top + RAND, 0.28, 0.26), x - half - 0.35, x + half + 0.35, ZANDSTEEN);
  if (kop === 'fronton') plaat(m, [[x - half - 0.35, top + 0.48], [x + half + 0.35, top + 0.48], [x, top + 1.05]], 0, 0.2, ZANDSTEEN);
  m.laag('klein', () => {
    plaat(m, [[x - 0.13, top - 0.06], [x + 0.13, top - 0.06], [x + 0.2, top + 0.34], [x - 0.2, top + 0.34]], 0, 0.2, ZANDSTEEN);
    plaat(m, omlijsting(omtrek, -0.1), -NEG, -NEG + 0.1, KOZIJN);
    // Een zware regel op tweederde: daaronder schuift het raam open.
    const regel = y + (rond ? hoog - half : hoog * 0.66);
    plaat(m, rechthoek(x, regel - 0.06, breed, 0.12), -NEG, -NEG + 0.12, KOZIJN);
  });
}
