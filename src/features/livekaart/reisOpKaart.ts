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

/** De echte weg als we die kennen, anders recht van halte naar halte. */
export function padVan(etappe: Etappe): Coordinaat[] {
  return etappe.pad.length > 1 ? etappe.pad : stopsVan(etappe).map(({ plek }) => plek);
}

export function kaarttitel({ soort, naam, lijn, ritnummer, aankomst }: Etappe): string {
  if (soort === 'lopen') return `Lopen naar ${aankomst.halte}`;
  return ritnummer ? `${naam} ${ritnummer} volgen` : `${naam} ${lijn?.nummer ?? ''} op de kaart`;
}

export function standTekst(rit: string | null, trein: Treinpositie | undefined, klok: (tijd: string) => string): string {
  if (!trein) return `Trein ${rit} meldt nu geen positie`;
  const snelheid = trein.snelheid === null ? '' : `${Math.round(trein.snelheid)} km/u, `;
  return `${snelheid}bijgewerkt ${klok(trein.bijgewerkt)}`;
}
