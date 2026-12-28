/** Eén bord aan een paal. `beeld` is de code met waarde en soort, zoals `A1/30/zone` of `C4/R`; zie `beeld/borden.ts`. */
export type Bord = readonly [beeld: string, kijktNaar: number, onderbord?: string];

/**
 * Waar de borden aan hangen. `lantaarn`: die staat er al, dus er komt geen eigen paal. `smal`: een paal waar je doorheen mag lopen,
 * want hij staat in een doorgang waar je er anders niet langs kunt.
 */
export type Drager = 'paal' | 'lantaarn' | 'smal';

/** Een paal met borden. */
export type Bordpaal = readonly [lat: number, lng: number, aan: Drager, borden: readonly Bord[]];

export type Lichtsoort = 'auto' | 'voet';
/** Een stoplicht. `beurt` zegt welke richtingen van een kruising samen groen krijgen. */
export type Stoplicht = readonly [lat: number, lng: number, kijktNaar: number, soort: Lichtsoort, kruising: number, beurt: 0 | 1];

/** Bestand in `services/omgeving/straatbeeld/`, gemaakt met `scripts/omgeving/verkeersborden.ts`. */
export interface Straatbeeld {
  /** Bronvermelding reist mee met de gegevens. */
  bron: string;
  opgehaald: string;
  palen: readonly Bordpaal[];
  /** Gemaakt met `scripts/omgeving/stoplichten.ts`; niet elke stad heeft ze. */
  lichten?: readonly Stoplicht[];
}
