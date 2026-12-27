import type { Fietspunt } from '../../fiets/vorm/bouwsel';

/** Hoe precies: 2 is de scooter die je rijdt, 1 staat vlakbij, 0 zie je in de verte. */
export type Fijnheid = 0 | 1 | 2;

/**
 * Maten in meters, van een gewone elektrische stadsscooter van dit formaat: 1,9 lang met koffer en 0,7 breed. Punten zijn naar rechts,
 * omhoog en vooruit, vanaf de grond midden tussen de wielen.
 */
export const BASIS_M = 1.28;
export const WIEL_M = 0.235;
export const BAND_M = 0.052;
export const VOORAS: Fietspunt = [0, WIEL_M, BASIS_M / 2];
export const ACHTERAS: Fietspunt = [0, WIEL_M, -BASIS_M / 2];
/** Midden bovenop het zadel, waar de bestuurder zit. */
export const ZADEL: Fietspunt = [0, 0.775, -0.2];
export const HANDVAT = { opzij: 0.31, hoog: 0.985, vooruit: 0.235 } as const;
/** Voeten staan naast elkaar op de vloerplaat. */
export const VOETEN = { opzij: 0.105, hoog: 0.335, vooruit: 0.22 } as const;
/** Sta je stil, dan staat je linkervoet hier op de grond. */
export const VOET_GROND: Fietspunt = [-0.33, 0, 0.02];
/** De koffer: midden, halve breedte, halve hoogte en halve lengte. Het deksel begint op `naad`. */
export const KOFFER = { hoog: 0.925, vooruit: -0.815, breed: 0.2, dik: 0.145, lang: 0.19, naad: 0.96 } as const;
/** Zoveel ruimte neemt een geparkeerde scooter in, van het midden naar opzij, naar voren en naar achteren. */
export const RUIMTE = { opzij: 0.36, voor: 0.88, achter: 1.01, hoog: 1.15 } as const;
