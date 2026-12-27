import type { Vertrekregel } from '@/lib/3d/station/typen';
import type { Vertrek } from '@/services/ov/types';

/** Wat er op de borden staat. Zonder bekend spoor kan een trein op geen enkel bord. */
export function bordregels(vertrekken: readonly Vertrek[]): (Vertrekregel & { rit: string })[] {
  return vertrekken.flatMap(({ rit, spoor, gepland, verwacht, bestemming, via, naam, vervalt, meldingen }) => {
    if (!spoor) return [];
    const melding = meldingen.find((tekst) => tekst.startsWith('Rijdt niet')) ?? (vervalt ? 'Rijdt niet' : undefined);
    return [{ rit, spoor, gepland, verwacht, bestemming, via, treinsoort: naam, ...(melding && { melding }) }];
  });
}
