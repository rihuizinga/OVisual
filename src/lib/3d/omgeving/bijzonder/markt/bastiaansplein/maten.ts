import type { Standplaats } from '../neerzetten';

/** De kerstboom staat voor de supermarkt aan de oostkant, naar een foto; de plek op het plein is op het oog. */
export const BOOMPLEK: Standplaats = { PLEK: { lat: 52.009131, lng: 4.364449 }, KIJKT_NAAR: 308 };
export const BOOM = { x: 0, z: 0, hoog: 11.5 } as const;

/**
 * Hier sta je om de diepte in de straattekening te zien. Je kijkt naar het oosten, met de supermarkt erachter, zoals op de foto.
 * z loopt naar je toe, dus de tekening ligt van z = -2 tot z = -14.
 */
export const KIJKPLEK: Standplaats = { PLEK: { lat: 52.009005, lng: 4.36404 }, KIJKT_NAAR: 232 };
export const OOG_M = 1.6;
