import type { Gebaar, Stand } from '../../3d/wereld/typen';
import type { Winkelstaat } from '../winkelstaat';

/** Vaste plekken op de vloer van een winkel. */
export interface Winkelplekken {
  /** Net binnen, en net buiten. */
  binnen: Stand;
  buiten: Stand;
  /** Voor de bonscanner bij het poortje; niet elke winkel heeft er een. */
  poort: Stand | null;
  kassa: readonly Stand[];
  rij: readonly Stand[];
  personeel: readonly Stand[];
  /** Waar je wacht op je koffie of warme broodje, en waar je het pakt. */
  wacht: readonly Stand[];
  ophalen: Stand | null;
}

/** Zoveel van een winkel hebben klanten en personeel nodig. */
export interface Winkelruimte {
  staat: Winkelstaat;
  plekken: Winkelplekken;
  /** Vakken waar klanten uit kunnen kiezen, met waar je dan staat. */
  vakken: readonly { id: string; sta: Stand; deur: string | null }[];
  /** Zelf scannen, of personeel dat alles doet. */
  zelfscan: boolean;
  /** Wat je aan de balie kunt bestellen. */
  kaart: readonly string[];
}

/** Eén ding om te doen: loop naar `doel`, maak het gebaar, en roep na `duur` seconden `doe` aan. */
export interface Winkelstap {
  naam: string;
  /** Null is blijven staan. */
  doel: Stand | null;
  gebaar: Gebaar;
  duur: number;
  doe?: () => void;
  /** Kan de stap onderweg vervallen, zoals bij een kassa die intussen van een ander is? Vraag dan een nieuwe. */
  geldig?: () => boolean;
  /** Laatste stap: daarna is deze persoon weer van de wereld. */
  klaar?: true;
}
