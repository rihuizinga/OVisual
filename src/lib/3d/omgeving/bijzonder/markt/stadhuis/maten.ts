import type { Coordinaat } from '@/services/ov/types';

/**
 * Stadhuis van Delft, Markt 87, BAG 0503100000014169. Gemeten: omtrek, plek van de pilasters en het bordes (BAG) en alle hoogten
 * van goot, nok, schoorstenen, middentop en toren (AHN, 0,5 meter). Geschat: de indeling binnen de gevel.
 * Meters vanaf het midden van de voorgevel: x naar rechts, z naar het plein, gezien van het plein.
 */
export const PLEK: Coordinaat = { lat: 52.0115145, lng: 4.3586112 };
/** Kompasrichting waarin de voorgevel kijkt. */
export const KIJKT_NAAR = 59.6;

export const HALF = 13.1;
export const DIEP = 26;
export const GOOT = 11.7;
export const NOK = 17;
/** De vleugels liggen om een binnenplaats: hun nok ligt op deze afstand van het midden en van de voorgevel. */
export const NOK_X = 9;
export const NOK_Z = -4.2;
export const NOK_EIND = -22.2;
/** Binnenplaats, nu overdekt met een plat dak. */
export const HOF = { half: 5.3, voor: -7.7, hoogte: 11.2, rand: 12.9 } as const;
/** Zijgevels hebben een topgevel in het midden. */
export const ZIJTOP = { z: -12.4, half: 1.9, nok: 17.2 } as const;

/** Midden van de pilasters, aan beide kanten van de deur, en hun breedte. */
export const PILASTERS = [4.15, 8.35, 12.35] as const;
export const PILASTER_M = 0.9;
/** Twee smallere pilasters naast de deur. */
export const BIJPILASTER = 1.55;
/** Midden van de ramen, met de breedte van het raam en van één luik. */
export const RAMEN = [
  { x: 2.82, breed: 0.9, luik: 0.4, schelp: true },
  { x: 6.25, breed: 1.6, luik: 0.72 },
  { x: 10.35, breed: 1.6, luik: 0.72 },
] as const;
/** Zo hoog zit de tussenlijst in het raam; de luiken hangen alleen naast de helft eronder. */
export const TUSSEN = 0.52;
/** Onderkant en hoogte van de ramen op beide bouwlagen. */
export const LAGEN = [{ y: 1.55, hoog: 3 }, { y: 6.95, hoog: 2.9 }] as const;
/** Voordeur en balkondeur, allebei in het midden met een ronde boog. */
export const DEUREN = [{ y: 0.95, breed: 1.7, hoog: 3.05, diep: 0.5 }, { y: 5, breed: 1.5, hoog: 3.4, diep: 0.4 }] as const;
export const LIJSTEN = [{ y: 5.4, hoog: 0.75 }, { y: 10.75, hoog: 0.95 }] as const;

export const TOREN = {
  x: 0.2, z: -19.9, half: 4.4, muur: 31.5, spits: 39.6, wijzer: 43.3, hoektoren: 35.2, dakkapel: 37,
} as const;
export const SCHOORSTENEN = [[9, -6.5], [-9, -6.5], [9, -16.7], [-9, -16.7]] as const;
/** Bovenkant van de steen; het smeedijzeren kroontje erop is te dun voor de hoogtekaart. */
export const SCHOORSTEEN_TOP = 20.9;

/**
 * Twee lange rijen gestalde fietsen langs de linkerkant, gemeten in de luchtfoto. Hoeveel er staan is geschat; op de foto staat
 * het er vol.
 */
export const FIETSVAKKEN = [[-17.7, -13.8, -22.6, -1.6]] as const;
/** Het midden van elke rij, met waar hij begint en eindigt. */
export const FIETSRIJEN = FIETSVAKKEN.flatMap(([x0, x1, z0, z1]) => [0.25, 0.75].map((deel) => [x0 + (x1 - x0) * deel, z0, z1] as const));
