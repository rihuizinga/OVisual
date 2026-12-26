import type { Wegvlak } from './wegdelen';

/** Zoals de kaart het zelf noemt, voor wie de grond wil tekenen; `null` als de kaart het niet weet. */
export interface Kaartwoorden {
  /** Bij wegen, zoals `voetpad` of `spoorbaan`. */
  functie: string | null;
  /** Het preciefst bekende oppervlak, zoals `gebakken klinkers`, `gras- en kruidachtigen` of `open verharding`. */
  oppervlak: string | null;
}

/** Wegdek waar je mag fietsen of lopen, met de woorden van de kaart erbij. */
export type Wegdeel = Wegvlak & Kaartwoorden;

/** Alle andere grond: groen, erf, en wegen waar je niet mag fietsen, zoals trap, spoorbaan en snelweg. */
export interface Terreindeel extends Kaartwoorden, Pick<Wegvlak, 'hoogte' | 'randen'> {
  laag: 'begroeid' | 'onbegroeid' | 'weg';
}
