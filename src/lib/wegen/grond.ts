import type { Plattegrond } from '../../services/ov/types.ts';
import type { Wegvlak } from './wegdelen';

/** Zoals de kaart het zelf noemt, voor wie de grond wil tekenen; `null` als de kaart het niet weet. */
export interface Kaartwoorden {
  /** Zoals `voetpad`, `spoorbaan`, `waterloop`, `muur` of `overkapping`; een overkapping hangt erboven en is zelf geen grond. */
  functie: string | null;
  /** Het preciefst bekende oppervlak, zoals `gebakken klinkers`, `gras- en kruidachtigen` of `open verharding`. */
  oppervlak: string | null;
}

/** Wegdek waar je mag fietsen of lopen, met de woorden van de kaart erbij. */
export type Wegdeel = Wegvlak & Kaartwoorden;

/** Waar een stuk grond op de kaart bij hoort. `eiland`: berm of verkeerseiland, `oever`: talud langs water, `muur`: ook een breed hek. */
export type Grondlaag = 'begroeid' | 'onbegroeid' | 'weg' | 'water' | 'oever' | 'eiland' | 'pand' | 'muur';

/** Alle andere grond: groen, erf, water, gebouwen, en wegen waar je niet mag fietsen, zoals trap, spoorbaan en snelweg. */
export interface Terreindeel extends Kaartwoorden, Pick<Wegvlak, 'hoogte' | 'randen'> {
  laag: Grondlaag;
}

/** Samen vereenvoudigd: waar twee stukken elkaar raken, hebben ze precies dezelfde rand, ook tussen wegdelen en terrein. */
export interface Grond {
  wegdelen: Wegdeel[];
  terrein: Terreindeel[];
  /** Looppaden verder van het station, voor de oversteekplaatsen daar. Die bij het station staan in de plattegrond. */
  paden?: Plattegrond['paden'];
}
