import type { Standplaats } from '../neerzetten';

/**
 * Noordkant van de Markt. Gemeten in de luchtfoto van PDOK: waar de luifels hangen, hoe ver ze uitsteken en waar tafels staan.
 * De breedte van elke luifel is die van het pand erachter (BAG).
 * Geschat: welke luifel welke kleur heeft, het soort meubels, de parasols en de hoogten.
 * Meters langs de gevels: x naar rechts vanaf Markt 24, z van de gevel naar het plein.
 */
export const NOORDKANT: Standplaats = { PLEK: { lat: 52.0118024, lng: 4.3586834 }, KIJKT_NAAR: 149.6 };

export interface Luifel {
  van: number;
  tot: number;
  diep: number;
  /** Kleur van het doek; zonder kleur is het wit. */
  kleur?: 'blauw' | 'geel';
}
export const LUIFELS: readonly Luifel[] = [
  { van: 0, tot: 4.5, diep: 2 }, { van: 5, tot: 9.5, diep: 2, kleur: 'blauw' },
  { van: 16.4, tot: 19.8, diep: 3 }, { van: 20.5, tot: 24.1, diep: 3 }, { van: 24.6, tot: 29.5, diep: 3 },
  { van: 30.1, tot: 33.7, diep: 3, kleur: 'geel' }, { van: 35.6, tot: 41.6, diep: 3.2 }, { van: 42.4, tot: 49, diep: 3.6 },
  { van: 53.9, tot: 59.1, diep: 4.2, kleur: 'blauw' }, { van: 59.7, tot: 63.3, diep: 4.2 },
];

/** Vak met tafels. Ertussen en langs de gevel blijft ruimte om te lopen. */
export interface Terras {
  van: number;
  tot: number;
  voor: number;
  achter: number;
}
export const TERRASSEN: readonly Terras[] = [
  { van: 0, tot: 9.6, voor: 10.4, achter: 4.2 }, { van: 11.6, tot: 17.4, voor: 10.4, achter: 4.6 },
  { van: 22, tot: 29.4, voor: 9.6, achter: 5 }, { van: 31.4, tot: 38.4, voor: 11.6, achter: 5 },
  { van: 40.4, tot: 46.6, voor: 11.6, achter: 5.2 }, { van: 48.6, tot: 52.8, voor: 10.6, achter: 5.6 },
  { van: 54.8, tot: 59.6, voor: 9.8, achter: 5.8 }, { van: 61.6, tot: 66.4, voor: 9.8, achter: 5.8 },
];

/** De kerstboom, op een plek die het zicht op stadhuis en kerk vrij laat; geschat. */
export const KERSTBOOM = { x: 10, z: 15, hoog: 13 } as const;
