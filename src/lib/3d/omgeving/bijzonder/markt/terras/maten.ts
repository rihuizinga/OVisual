import type { Punt } from '../../../../spoor/spoorpad';
import type { Standplaats } from '../neerzetten';
import * as waag from '../waag/plek';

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

/** Zuidkant, vanaf de Oude Langendijk langs de gevels: x naar rechts, z naar het plein. De gevellijn is gemeten (BAG). */
export const ZUIDKANT: Standplaats = { PLEK: { lat: 52.0114180, lng: 4.3592865 }, KIJKT_NAAR: 328.17 };

/** Een rij terrassen met dezelfde meubels. */
export interface Terrasrij {
  bij: Standplaats;
  terrassen: readonly Terras[];
  /** Rieten stoelen in plaats van houten. */
  riet?: boolean;
  /** Windschermen en een krijtbord; alleen waar het terras los op het plein ligt. */
  scherm?: boolean;
  /** Welke terrassen grijze parasols hebben; de rest is wit. */
  grijs?: readonly number[];
  /** Ook in de winter staan alle tafels buiten. */
  heelJaar?: true;
  /** Hier staat een boom: daar komt geen tafel. */
  bomen?: readonly Punt[];
}

/** Alle terrassen op één plein. */
export interface Terrasplein {
  /** De groep hangt aan deze plek. */
  bij: Standplaats;
  rijen: readonly Terrasrij[];
  luifels: readonly Luifel[];
  /** Met een kerstboom in december, op deze plek. */
  boom?: { x: number; z: number };
}

/**
 * Bij de Waag zijn de vakken met tafels gemeten in de luchtfoto. Aan de zuidkant ligt de stoep daar in de schaduw:
 * die groepjes, dicht tegen de gevel, zijn geschat naar een beschrijving van foto's van de eigenaar.
 */
export const RIJEN: readonly Terrasrij[] = [
  { bij: NOORDKANT, terrassen: TERRASSEN, scherm: true, grijs: [2, 5, 6] },
  {
    bij: ZUIDKANT, riet: true,
    terrassen: [
      { van: 3, tot: 7, voor: 2.9, achter: 0.9 }, { van: 13, tot: 19, voor: 2.9, achter: 0.9 },
      { van: 25, tot: 29, voor: 2.9, achter: 0.9 },
    ],
  },
  {
    bij: waag, grijs: [1],
    terrassen: [
      { van: 9.6, tot: 16, voor: 11.8, achter: 8 }, { van: 1.4, tot: 7.4, voor: 13.2, achter: 8.4 },
      { van: -6.8, tot: -0.8, voor: 14, achter: 9 }, { van: -14.4, tot: -9, voor: 14.6, achter: 9.2 },
    ],
  },
];

/** De kerstboom, op een plek die het zicht op stadhuis en kerk vrij laat; geschat. */
export const KERSTBOOM = { x: 10, z: 15, hoog: 13 } as const;

export const MARKTPLEIN: Terrasplein = { bij: NOORDKANT, rijen: RIJEN, luifels: LUIFELS, boom: KERSTBOOM };
