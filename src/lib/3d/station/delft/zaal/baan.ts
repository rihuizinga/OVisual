import type { Punt } from '../../../spoor/spoorpad';
import { HAL_Y, TUSSEN_Y } from '../plan';

/**
 * De baan van de westelijke uitgang, rechtdoor van de zaal naar de Coenderstraat. Het open stuk volgt het fietspad op de kaart (BGT);
 * de hoogte bij de mond en de lengte van de helling zijn gemeten, zie `docs/stalling-delft.md`.
 */
const [ZAALKANT_V, MOND, BOVEN] = [-19, [-34, 104.7], [-84, 125.6]] as const;
/** Bij de mond ligt de vloer op deze hoogte. */
const MOND_Y = -3.9;
/** Halve breedte van fietspad en voetpad samen; op de kaart is de mond 5,2 meter breed. */
export const HALF_M = 2.6;

const LENGTE = Math.hypot(BOVEN[0] - MOND[0], BOVEN[1] - MOND[1]);
const RICHTING = [(BOVEN[0] - MOND[0]) / LENGTE, (BOVEN[1] - MOND[1]) / LENGTE] as const;
/** Van de rand van de zaal tot waar de straat opengaat, en tot boven. */
export const MOND_M = (MOND[0] - ZAALKANT_V) / RICHTING[0];
export const BOVEN_M = MOND_M + LENGTE;
const BEGIN: Punt = [ZAALKANT_V, MOND[1] - RICHTING[1] * MOND_M];

/** `s` meter vanaf de zaal en `d` meter opzij; positief is naar het noorden. */
export const plekOp = (s: number, d: number): Punt =>
  [BEGIN[0] + RICHTING[0] * s - RICHTING[1] * d, BEGIN[1] + RICHTING[1] * s + RICHTING[0] * d];

export function opBaan([v, u]: Punt): { s: number; d: number } {
  const [dv, du] = [v - BEGIN[0], u - BEGIN[1]];
  return { s: dv * RICHTING[0] + du * RICHTING[1], d: -dv * RICHTING[1] + du * RICHTING[0] };
}

export function hoogteOp(s: number): number {
  if (s <= 0) return TUSSEN_Y;
  if (s < MOND_M) return TUSSEN_Y + ((MOND_Y - TUSSEN_Y) * s) / MOND_M;
  return s >= BOVEN_M ? HAL_Y : MOND_Y + ((HAL_Y - MOND_Y) * (s - MOND_M)) / LENGTE;
}

export const strook = (van: number, tot: number, half: number): Punt[] =>
  [plekOp(van, -half), plekOp(tot, -half), plekOp(tot, half), plekOp(van, half)];

/** Hier zit in de zuidwand van de tunnel de ingang van stalling 3. */
export const ZIJDEUR = [MOND_M - 4.7, MOND_M - 0.1] as const;

/** Verderop, in de noordmuur langs de helling, zit de ingang van stalling 2; gemeten op een ontwerpbeeld. */
export const TUINDEUR = [MOND_M + 11.3, MOND_M + 14.7] as const;

/** Waar de baan door de westwand van de zaal gaat, van zuid naar noord. */
export const ZAALDEUR: readonly [Punt, Punt] = [-HALF_M, HALF_M].map((d): Punt => {
  const op = -(plekOp(0, d)[0] - ZAALKANT_V) / RICHTING[0];
  return [ZAALKANT_V, plekOp(op, d)[1]];
}) as [Punt, Punt];
