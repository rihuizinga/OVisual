import type { Toeval } from '@/lib/rekenen/toeval';
import type { Navigatie, Plaats, Stand, Zitplek } from '../../wereld/typen';
import { GEMEENTE, type Gebied } from '../typen';
import { kiesGewogen, stap, ver } from './meten';

/** Van hier loop je naar de stoel toe, en zo dichtbij moet je kunnen komen. */
const [ERVOOR_M, BIJ_STOEL_M] = [1, 0.75];
/** Een stoel vlak voor een balie pak je van opzij. */
const [OPZIJ_M, KWART] = [1.3, Math.PI / 2];
const POGINGEN = 14;

export interface Zitje {
  /** De stoel, op vloerhoogte. */
  zitje: Zitplek;
  /** Waar je staat voordat je gaat zitten, met je rug naar de stoel. */
  doel: Stand;
  gebied: Gebied;
}

/** Alle stoelen en banken waar je echt voor kunt gaan staan. */
export function zoekZitjes(lijst: readonly Zitplek[], navigatie: Pick<Navigatie, 'stap'>, gebiedVan: (plek: Plaats) => Gebied | null) {
  return lijst.flatMap(({ id, ...stoel }): Zitje[] => {
    const vanaf = (begin: Stand): Zitje[] => {
      const gebied = gebiedVan(begin);
      const doel = { ...navigatie.stap(begin, stoel.x - begin.x, stoel.z - begin.z), hoek: stoel.hoek };
      return gebied && ver(doel, stoel) < BIJ_STOEL_M ? [{ zitje: { ...stoel, y: doel.y, id }, doel, gebied }] : [];
    };
    const recht = vanaf(stap(stoel, ERVOOR_M));
    if (recht.length > 0 || gebiedVan(stoel) !== GEMEENTE) return recht;
    return [-KWART, KWART].flatMap((opzij) => vanaf(stap({ ...stoel, hoek: stoel.hoek + opzij }, OPZIJ_M))).slice(0, 1);
  });
}

/** Een vrije stoel, het liefst niet pal naast een ander. */
export function kiesZitje(
  kansen: readonly Zitje[], gewicht: (plek: Plaats) => number, bezet: readonly Plaats[], toeval: Toeval,
): Zitje | null {
  for (let i = 0; i < POGINGEN && kansen.length > 0; i++) {
    const kans = kiesGewogen(kansen, ({ doel }) => gewicht(doel), toeval)!;
    const ruim = i < POGINGEN / 2 ? 1.1 : 0.5;
    if (bezet.every((ander) => ver(ander, kans.doel) >= ruim)) return kans;
  }
  return null;
}
