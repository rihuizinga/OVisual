import type { Afvalsoort } from '../../3d/wereld/afval/afval';
import type { Product, Schapsoort, Vorm } from '../producten';

/** Eén product op een regel. De prijs is in centen en geschat; het merk is verzonnen. */
export type Rij = readonly [
  id: string, naam: string, prijs: number, merk: string, vorm: Vorm, maat: Product['maat'], inhoud: string, etiket: string,
  afval: Afvalsoort | null, extra?: 'statiegeld',
];

/** Alles wat bij elkaar op een schap hoort, wat je ermee doet, en in hoeveel happen of slokken het op is. */
export type Warengroep = readonly [schap: Schapsoort, manier: Product['manier'], happen: number, rijen: readonly Rij[]];
