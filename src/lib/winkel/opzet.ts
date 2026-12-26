import type { Bon } from './kassa';
import type { Voorraadvak } from './voorraad';

export type Klank = 'piep' | 'deur' | 'poort' | 'fout' | 'betaald' | 'pak' | 'koffie' | 'bon' | 'bonscan';

/** Waar personeel iets over kan zeggen; dezelfde namen als de dienstzinnen in `@/gesprekken`. */
export type Dienst = 'bestellen' | 'betalen' | 'ophalen' | 'nietBetaald' | 'tasVol' | 'afvalWeg' | 'voordringen';

export interface Vak extends Voorraadvak {
  /** De deur die er eerst voor open moet. */
  deur: string | null;
  /** Uit de muur: eerst betalen, dan gaat het luikje open. */
  luik?: true;
}

export interface Winkelopzet {
  vakken: readonly Vak[];
  deuren: readonly string[];
  kassas: readonly string[];
  /** Heeft de winkel een poortje dat pas opengaat met je bonnetje? */
  poort: boolean;
  /** Zoveel mensen passen er in de rij. */
  rijplekken: number;
  /** Hoeveel er nog in iemands tas past. Zonder dit past alles. */
  tasruimte?: (wie: string) => number;
  /** Er is betaald. `mee` heb je al in handen; de rest komt later van de balie. */
  bijGekocht?: (wie: string, bon: Bon, mee: readonly string[]) => void;
  /** Wat aan de balie betaald is, is nu opgehaald. */
  bijOpgehaald?: (wie: string, product: string) => void;
  /** Iemand stopt het bonnetje in de tas. */
  bijBonnetje?: (wie: string) => void;
  /** Er klonk iets, bij dit vak, deze deur of deze kassa. */
  bijKlank?: (klank: Klank, bron: string) => void;
  /** Rekent personeel af? Aan een zelfscankassa zegt niemand iets. */
  bediend?: boolean;
  /** Een moment waarop personeel iets tegen deze persoon zegt. */
  bijDienst?: (actie: Dienst, wie: string) => void;
}
