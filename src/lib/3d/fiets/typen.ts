import type { Plaats } from '../wereld/typen';

/** Waar je op rijdt. In een voetgebied loop je met de fiets aan de hand. */
export type Wegsoort = 'fietspad' | 'straat' | 'drukke weg' | 'parkeervak' | 'voetgebied';

export interface Ondergrond {
  soort: Wegsoort;
  /** Hoogte van het wegdek. */
  hoogte: number;
}

/** Wat ligt hier? `null` betekent: hier kom je met de fiets niet. Onbekend is ook `null`. */
export type Rijdbaar = (plek: Plaats) => Ondergrond | null;

export type Fietstype = 'stadsfiets' | 'moederfiets' | 'vouwfiets' | 'sportfiets' | 'bakfiets' | 'huurfiets';

/** Alles wat er aan een fiets beweegt, in radialen en meters. */
export interface Fietsstand extends Plaats {
  /** Kijkrichting: 0 is noord, rechtsom. */
  hoek: number;
  /** Meters per seconde; achteruit is negatief. */
  snelheid: number;
  /** Overhellen, naar rechts positief. */
  helling: number;
  /** Neus omhoog is positief. */
  stijging: number;
  /** Stuuruitslag, naar rechts positief. */
  stuur: number;
  /** Stand van de trappers; loopt door. */
  trapper: number;
  /** Afgelegde weg van het voorwiel en achterwiel. */
  gereden: number;
}

/** Afstand tussen de wielassen. De plek van een fiets is het midden daartussen. */
export const WIELBASIS_M = 1.1;
