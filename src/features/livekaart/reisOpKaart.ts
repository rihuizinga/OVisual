import type { Coordinaat, Etappe, Treinpositie } from '@/services/ov/types';

export interface StopOpKaart {
  halte: string;
  plek: Coordinaat;
  /** In- of uitstappen, geen tussenstop. */
  eindpunt: boolean;
}

export function stopsVan({ vertrek, tussenstops, aankomst }: Etappe): StopOpKaart[] {
  const stops = [vertrek, ...tussenstops, aankomst];
  return stops.flatMap(({ halte, plek }, i) =>
    plek ? [{ halte, plek, eindpunt: i === 0 || i === stops.length - 1 }] : [],
  );
}

export function standTekst(rit: string | null, trein: Treinpositie | undefined, klok: (tijd: string) => string): string {
  if (!trein) return `Trein ${rit} meldt nu geen positie`;
  const snelheid = trein.snelheid === null ? '' : `${Math.round(trein.snelheid)} km/u, `;
  return `${snelheid}bijgewerkt ${klok(trein.bijgewerkt)}`;
}
