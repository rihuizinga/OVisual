import type { Toeval } from '@/lib/rekenen/toeval';
import type { Navigatie, Plaats, Stand, Zitplek } from '../../wereld/typen';
import type { Gebied } from '../typen';
import { kiesGewogen, stap, ver } from './meten';

/** Het zitvlak ligt zo hoog boven de vloer. */
const ZITHOOGTE_M = 0.46;
/** Van hier loop je naar de stoel toe, en zo dichtbij moet je kunnen komen. */
const [ERVOOR_M, BIJ_STOEL_M] = [1, 0.75];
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
  return lijst.flatMap(({ id, ...zitje }): Zitje[] => {
    const stoel = { ...zitje, y: zitje.y - ZITHOOGTE_M };
    const ervoor = stap(stoel, ERVOOR_M);
    const gebied = gebiedVan(ervoor);
    const doel = { ...navigatie.stap(ervoor, stoel.x - ervoor.x, stoel.z - ervoor.z), hoek: stoel.hoek };
    return gebied && ver(doel, stoel) < BIJ_STOEL_M ? [{ zitje: { ...stoel, y: doel.y, id }, doel, gebied }] : [];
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
