/** Gedeelde vormen van de huiskamer. Alles hierin komt uit logboeken, git of metingen; niets is verzonnen. */

export const ONBEKEND = 'onbekend';

/** Wat een agent aantoonbaar doet, afgeleid uit zijn laatste handeling. */
export type Soort =
  | 'start'
  | 'leest'
  | 'zoekt'
  | 'schrijft'
  | 'verwijdert'
  | 'opdracht'
  | 'toets'
  | 'bekijkt'
  | 'bewaart'
  | 'overlegt'
  | 'vraagt'
  | 'wacht'
  | 'klaar'
  | 'bestand'
  | 'commit'
  | 'beurt-om';

export interface Toetsuitslag {
  geslaagd: number;
  mislukt: number;
}

export interface Gebeurtenis {
  id: string;
  tijd: string;
  /** Nummer van de agent, of `onbekend`. */
  agent: string;
  rol: string;
  taak: string;
  soort: Soort;
  /** Plek in de code, altijd vanaf de hoofdmap van het project. */
  bestanden: string[];
  /** Of de handeling nog loopt, gelukt is of een fout gaf. */
  status: 'loopt' | 'gelukt' | 'fout' | 'onbekend';
  git?: string;
  toetsuitslag?: Toetsuitslag;
  omschrijving: string;
}

/** Eén opdracht aan één agent. */
export interface Taak {
  id: string;
  rol: string;
  omschrijving: string;
  begonnen: string;
  laatsteTeken: string;
  /** De agent heeft zijn verslag ingeleverd. */
  klaar: boolean;
  /** Is al het werk overgenomen in de hoofdversie? `null`: er is niets om over te nemen, of het is onbekend. */
  samengevoegd: boolean | null;
  eigenCommits: number;
  wijzigingen: Wijziging[];
  /** Zoveel oudere wijzigingen staan niet in de lijst. */
  meer?: number;
}

export interface Wijziging {
  pad: string;
  soort: 'nieuw' | 'gewijzigd' | 'verwijderd';
  tijd: string;
  regels: number;
  /** Staat de wijziging al in een commit op de eigen tak? */
  bewaard: boolean;
}

export interface Boek {
  pad: string;
  soort: 'code' | 'toets' | 'stijl' | 'gegevens';
  regels: number;
  commit?: { hash: string; tijd: string; onderwerp: string };
  commits: number;
  /** `null`: van dit boek nog niet bekend. */
  importeert: string[] | null;
  gebruiktDoor: string[] | null;
  toets?: string;
}

export interface Laatje {
  naam: string;
  uitleg: string;
  boeken: Boek[];
  /** Aantal codebestanden in de volste map; daar geldt de grens voor. */
  volste: number;
  /** Zoveel codebestanden staan niet in `boeken`. */
  meer?: number;
}

export type Rommelsoort =
  'functie' | 'regel' | 'map' | 'toets' | 'kring' | 'ongebruikt' | 'type' | 'lint' | 'todo' | 'botsing' | 'dubbel';
export type Ernst = 'kritiek' | 'functioneel' | 'technische schuld' | 'waarschuwing' | 'mogelijk';

export interface Vondst {
  id: string;
  soort: Rommelsoort;
  ernst: Ernst;
  bestand: string;
  regel?: number;
  titel: string;
  advies: string;
  /** Rol van de agent als het probleem alleen in diens eigen versie zit; anders `onbekend`. */
  rol: string;
}

export interface Probleem extends Vondst {
  eerstGezien: string;
  opgelostOp?: string;
  /** Staat voor zoveel dezelfde problemen; ontbreekt bij één. */
  aantal?: number;
  /** Laatste commit die deze regel raakte. */
  commit?: string;
}

export interface Meting {
  tijd: string;
  /** Wat er in de hoofdversie lag. */
  aantallen: Partial<Record<Rommelsoort, number>>;
  /** Wat er nog in werk van agents zat. */
  bijAgents: number;
  toetsen?: Toetsuitslag;
  /** Commit, als deze versie achteraf is nagemeten. */
  versie?: string;
}

export interface Controle {
  tijd: string;
  versie: string;
  /** `null`: dit deel gaf geen leesbare uitslag. */
  typefouten: number | null;
  lintfouten: number | null;
  toetsen: Toetsuitslag | null;
}

/** Wat een agent zelf vertelt, letterlijk overgenomen. Een leeg veld is niet ingevuld. */
export interface Verslag {
  rol: string;
  tijd: string;
  doe: string;
  gelukt: string;
  lastig: string;
  nodig: string;
  straks: string;
  /** Voor wie `nodig` bedoeld is. Ontbreekt het, dan is het een wens aan een collega. */
  voor?: 'eigenaar' | 'collega';
}

/** Het lijstje dat een agent zelf bijhoudt, op volgorde van de agent. */
export interface Priotaak {
  id: string;
  tekst: string;
  stand: 'open' | 'bezig' | 'klaar';
}
export interface Prio {
  rol: string;
  taken: Priotaak[];
}

/** Het overzicht dat de scrummaster in gewone taal bijhoudt. */
export interface Overzicht {
  tijd: string;
  regels: string[];
}

/** `online` pas als het echt op de website staat. */
export type Wensstand = 'gepland' | 'bezig' | 'getest' | 'samenvoegen' | 'online';

/** Iets wat de eigenaar vroeg, en hoe ver het is. De hoofdarchitect houdt dit bij. */
export interface Eigenaarswens {
  id: string;
  tekst: string;
  stand: Wensstand;
  /** Wie eraan werken. */
  rollen: string[];
  uitleg?: string;
}
export interface Wensenlijst {
  tijd: string;
  wensen: Eigenaarswens[];
}

export interface Nakijkwerk {
  tijd: string;
  onderwerp: string;
}

export interface Hoofdcontrole {
  versie: string;
  tijd: string;
  uitslag: 'goed' | 'fout' | 'loopt';
}

/** Of de sessie van een agent draait: `nee` is even niet bezig, `uit` is afgesloten. */
export type Draait = 'ja' | 'nee' | 'uit';

/** Echte tekens van agents op een eigen computer, naast hun verslag. */
export interface Tekens {
  /** Wanneer de koerier keek welke sessies draaien. */
  gezien?: string;
  /** `duw`: wanneer deze rol voor het laatst werk opstuurde. */
  rollen: { rol: string; duw?: string; draait?: Draait }[];
}

export interface Stand {
  gemaakt: string;
  bron: 'live' | 'momentopname';
  versie: string;
  gebeurtenissen: Gebeurtenis[];
  taken: Taak[];
  verslagen: Verslag[];
  prio: Prio[];
  overzicht?: Overzicht;
  wensen?: Wensenlijst;
  /** Agents die naar een eigen computer verhuisden. */
  eigen?: Verhuisd[];
  /** De gezamenlijke computer, waarop deze stand gemaakt is. */
  computer?: Computer;
  /** Werk dat op GitHub wordt gecontroleerd en nog niet in de hoofdversie zit. */
  nagekeken?: Nakijkwerk[];
  /** Uitslag van GitHub over precies de hoofdversie van nu. Ontbreekt die, dan is er geen verse uitslag. */
  github?: Hoofdcontrole | null;
  tekens?: Tekens;
  /** Lijsten zijn ingekort omdat er te veel nieuws was; de aantallen kloppen. */
  ingekort?: boolean;
  laatjes: Laatje[];
  problemen: Probleem[];
  controle: Controle | null;
  geschiedenis: Meting[];
}

/** Een agent met een eigen computer: sinds wanneer, en wanneer die computer zich voor het laatst meldde. */
export interface Verhuisd {
  rol: string;
  sinds: string;
  laatst: string;
  uit?: boolean;
  /** Alleen bekend uit verslagen: van de computer zelf is er (nog) geen meting, of die is weggehaald. */
  kaal?: boolean;
}

/** Waar een computer zijn rekenkracht aan besteedt, in vaste namen. */
export type Werksoort = 'controles' | "schermfoto's maken" | 'app bouwen' | 'looproutes doorrekenen' | 'stemmen maken' | 'overig';

/** Hoe vol een computer is. Alles gemeten. */
export interface Computer {
  tijd: string;
  kernen: number;
  /** Zoveel programma's wilden gemiddeld tegelijk rekenen, in de laatste minuut. */
  belasting: number;
  /** In bytes. */
  geheugen: { gebruikt: number; totaal: number };
  schijf: { gebruikt: number; totaal: number };
  /** Deel van alle rekenkracht, van 0 tot 1. Wat ontbreekt, was vrij. Zonder dit veld is er niet gemeten waarmee. */
  soorten?: { naam: Werksoort; deel: number }[];
  /** Zoveel controles wachten op hun beurt. Kan ontbreken als dat niet gemeten is. */
  rij?: number;
  /** Metingen van het laatste uur: tijd en belasting. */
  uur?: [string, number][];
  /** De computer is bewust uitgezet. */
  uit?: boolean;
}
