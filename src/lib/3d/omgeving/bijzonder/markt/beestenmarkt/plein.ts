import type { Punt } from '../../../../spoor/spoorpad';
import type { Standplaats } from '../neerzetten';
import type { Terrasplein } from '../terras/maten';

/**
 * De Beestenmarkt: een plein vol bomen en terrassen. De vakken met tafels, de namen en de bomen komen uit OpenStreetMap (ODbL),
 * gelezen op 30 december 2026. Geschat: looppaden tussen de vakken, het soort meubels, de parasols en hoe de naamborden eruitzien.
 * Meters langs de noordwestkant van het plein: x naar rechts, z van de gevels naar het midden.
 */
export const HOEK: Standplaats = { PLEK: { lat: 52.0115559, lng: 4.361945 }, KIJKT_NAAR: 143.7 };

const BOMEN: readonly Punt[] = [17.5, 33.5, 48].flatMap((z) => [3.9, 13.4, 20.9, 31.9, 41.4, 48.7].map((x): Punt => [x, z + x * 0.03]));

/** Een zaak met een terras hier; `x` en `z` zijn de plek van het naambord. */
export interface Zaak {
  naam: string;
  x: number;
  z: number;
  /** Graden: hoe het bord op het plein gedraaid staat. */
  draai?: number;
}
export const ZAKEN: readonly Zaak[] = [
  { naam: 'Kobus Kuch', x: 2.8, z: 13.4 }, { naam: 'Belvédère', x: 11.7, z: 13.4 }, { naam: 'Fratelli', x: 28.2, z: 13.4 },
  { naam: 'Moeke', x: 37.3, z: 13.4 }, { naam: 'De Beren', x: 57.4, z: 22, draai: 90 },
  { naam: 'Spijshuis De Dis', x: 57.7, z: 41.5, draai: 90 }, { naam: 'La Cubanita', x: 48.6, z: 57 },
];

export const BEESTENMARKT: Terrasplein = {
  bij: HOEK, luifels: [],
  rijen: [
    {
      bij: HOEK, heelJaar: true, bomen: BOMEN, grijs: [1, 3],
      terrassen: [
        { van: 0, tot: 5.6, achter: 14, voor: 27.2 }, { van: 7.4, tot: 16, achter: 14, voor: 27.2 },
        { van: 17.8, tot: 30, achter: 14, voor: 23.8 }, { van: 31.8, tot: 42.8, achter: 14, voor: 30 },
      ],
    },
    {
      bij: HOEK, heelJaar: true, riet: true, bomen: BOMEN,
      terrassen: [
        { van: 1.6, tot: 16, achter: 7.8, voor: 9.8 }, { van: 17.8, tot: 29.9, achter: 8, voor: 10.1 },
        { van: 31.4, tot: 42, achter: 8.1, voor: 10.3 }, { van: 58, tot: 61.4, achter: 13.2, voor: 33 },
        { van: 58.4, tot: 62, achter: 36.4, voor: 46.8 }, { van: 43.9, tot: 53.6, achter: 57.8, voor: 60.1 },
        { van: 35.2, tot: 42.6, achter: 57.6, voor: 60 }, { van: 15, tot: 21.6, achter: 57.3, voor: 59.9 },
      ],
    },
  ],
};
