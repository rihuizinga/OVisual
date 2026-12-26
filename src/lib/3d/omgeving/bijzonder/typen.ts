import type { Kleur, Materiaal, Pandkenmerken, Raam } from '../pand/typen';

/** Stuk van een toren of molen: een prisma dat naar boven toe smaller kan worden. */
export interface Torendeel {
  /** 4 is vierkant, 8 achtkantig. */
  zijden: number;
  /** Breedte onder en boven, in meters. */
  onder: number;
  boven: number;
  /** Hoogte boven de straat. */
  van: number;
  tot: number;
  kleur: Kleur;
  materiaal: Materiaal;
  raam?: Raam;
  /** Zet dit deel vier keer neer, op de hoeken van een vierkant met deze zijde: steunberen en pinakels. */
  hoekpunten?: number;
}

/** Iets hoogs dat in de vormen van het Kadaster ontbreekt of is afgekapt. */
export interface Toren {
  naam: string;
  lat: number;
  lng: number;
  /** Draaiing in graden, rechtsom vanaf het noorden. */
  hoek: number;
  delen: readonly Torendeel[];
  /** Molenwieken: hoogte van de as en lengte van de hele vlucht, in meters. */
  wieken?: { hoogte: number; vlucht: number };
}

/** Met de hand vastgelegd uiterlijk rond één station. Bronnen staan in docs/omgeving.md. */
export interface Bijzonder {
  panden: Pandkenmerken;
  torens?: readonly Toren[];
  ingangen?: readonly Ingang[];
}

/** Opening in een bekend gebouw, op de plek waar het looppad van de kaart door de muur gaat. */
export interface Ingang {
  bag: string;
  lat: number;
  lng: number;
  breed: number;
  hoog: number;
}
