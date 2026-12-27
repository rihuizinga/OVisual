import { bijzonderhedenVan } from './soorten';
import type { Treinplan } from './typen';

/** Midden van de balkons waar je met een rolstoel instapt en kunt blijven staan, vanaf de neus. Leeg als NS het niet tekent. */
export function vindRolstoelplekken(beeld: string, { deuren }: Pick<Treinplan, 'deuren'>): { langs: number; hoogte: number }[] {
  return (bijzonderhedenVan(beeld).rolstoel ?? []).flatMap((plek) => {
    const deur = deuren.find(({ van, tot }) => plek > van && plek < tot);
    return deur ? [{ langs: (deur.van + deur.tot) / 2, hoogte: deur.onder }] : [];
  });
}
