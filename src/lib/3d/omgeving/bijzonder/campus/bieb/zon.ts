import type { Coordinaat, Weer } from '@/services/ov/types';
import { zonnestand } from '@/lib/tijd/zon';

/** De weersbron meet geen directe zonnestraling. Alleen bij weinig wolken en een zon boven de horizon. */
export function picknickweer(moment: number, plek: Coordinaat, weer: Weer | null): boolean {
  return !!weer && !weer.mist && weer.neerslag === 'geen' && weer.sterkte === 0 && weer.bewolking <= 0.3
    && zonnestand(moment, plek).hoogte > 0;
}
