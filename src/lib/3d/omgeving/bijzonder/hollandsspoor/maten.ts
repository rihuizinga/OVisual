import type { Standplaats } from '../markt/neerzetten';
import type { Punt2 } from '../markt/vorm/typen';

/**
 * Station Den Haag Hollands Spoor (1891-1893, D.A.N. Margadant), rijksmonument 407956, BAG 0518100000352766.
 * Gemeten: de omtrek (BAG) en alle goten, daken, torens en de luifel (AHN). Wat er op de gevel zit staat in het monumentenregister;
 * de maten daarvan zijn geschat. Zie docs/stations/den-haag-hs.md.
 *
 * In meters, gezien vanaf het Stationsplein: x naar rechts, y omhoog en z naar je toe, vanaf het midden van de drie deuren.
 */
export const HOLLANDS_SPOOR: Standplaats = { PLEK: { lat: 52.0701968, lng: 4.3221968 }, KIJKT_NAAR: 324.2 };

/** Middendeel: vijf vakken breed, met op de hoeken een toren die iets naar voren staat. */
export const MIDDEN = { half: 9.7, achter: -17.8, goot: 15.5, knik: 17.4, top: 18.2 } as const;
/** De drie doorgangen naar de hal: midden en breedte uit de kaart (BGT). Daarboven zitten de grote ramen. */
export const DEUREN = [{ x: -3.7, breed: 3 }, { x: 0, breed: 2.8 }, { x: 3.75, breed: 2.9 }] as const;
export const DEUR = { open: 3.1, hoog: 4.5, diep: 0.9 } as const;
export const TOREN = { van: 5.45, tot: 9.7, voor: 0.5, diep: 4.4, goot: 16.6, koepel: 19.6, top: 21.8 } as const;
/** Hoog dak achter de versierde top: halve breedte onder en boven, en van voor naar achter. */
export const TOP = { half: 4.6, boven: 3.2, hoog: 19, voor: -0.9, achter: -10 } as const;
/** Hoogte van de vloeren in het middendeel. */
export const LAGEN = { een: 5.4, twee: 10.9 } as const;
export const LUIFEL = { half: 9.6, uit: 3, y: 3.8, zuilen: [-9.4, -5.4, -1.83, 1.83, 5.4, 9.4] } as const;

interface Vleugelmaat {
  van: number;
  tot: number;
  voor: number;
  achter: number;
  goot: number;
  knik: number;
  top: number;
}
/** Links het Koninklijk Paviljoen, rechts de langere vleugel. */
export const PAVILJOEN: Vleugelmaat = { van: -27.3, tot: -9.7, voor: -0.7, achter: -17.8, goot: 10.4, knik: 13.2, top: 13.8 };
export const VLEUGEL: Vleugelmaat = { van: 9.7, tot: 29.6, voor: -1.4, achter: -17.8, goot: 10.4, knik: 13.4, top: 13.9 };
/** De top van het paviljoen, en het eindstuk van de rechtervleugel dat iets naar voren staat. */
export const PAVILJOENTOP = { x: -18.6, half: 1.9, hoog: 15 } as const;
export const EINDSTUK = { van: 24.5, tot: 29.6, voor: -0.9 } as const;
/** Laag portaal schuin op de linkerhoek, met een balkon erop. De omtrek komt van de kaart. */
export const PORTAAL: { omtrek: readonly Punt2[]; goot: number } = {
  omtrek: [[-31, 2.9], [-25.5, 2.9], [-23.2, 0.7], [-23.2, -1.2], [-26.8, -4.9], [-28.7, -4.9], [-31, -2.6]], goot: 4.6,
};
/** Doorgang naar het eerste perron, aan de spoorkant van de rechtervleugel. */
export const PERRONDEUR = { x: 17.55, breed: 3.5, hoog: 3.6 } as const;
/** De lange overkapping rechts, met een flauw dak. */
export const OVERKAPPING = { van: 29.6, tot: 86.6, voor: -2.8, achter: -17.3, goot: 5.6, nok: 9.1 } as const;
