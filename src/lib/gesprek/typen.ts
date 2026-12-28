import type { Gebaar, Gezicht } from '@/lib/3d/wereld/typen';
import type { Drukte } from '@/services/ov/types';

export const ONDERWERPEN = [
  'bestemmingen', 'vertraging', 'storing', 'weer', 'werk', 'studie', 'hobby', 'vakantie', 'muziek', 'sport', 'steden', 'delft',
  'treinen', 'ov', 'dagelijks', 'reisadvies', 'ontmoeting', 'grappig',
] as const;
export type Onderwerp = (typeof ONDERWERPEN)[number];

export type Leeftijd = 'kind' | 'jong' | 'volwassen' | 'oud';
export type Aard = 'vriendelijk' | 'verlegen' | 'kortaf' | 'uitbundig' | 'dromerig' | 'nuchter' | 'grappig';
/** Waarom iemand liever niet praat. */
export type Afstand = 'haast' | 'rust' | 'koptelefoon';

/** Wie hier werkt. Zonder rol is iemand reiziger. `reisinfo` en `gemeente` zitten achter een balie, `markt` staat achter een kraam. */
export const ROLLEN = [
  'conducteur', 'service', 'kiosk', 'koffie', 'supermarkt', 'schoonmaak', 'spoor', 'bus', 'tram', 'reisinfo', 'gemeente',
  'markt', 'politie', 'bezorger', 'muzikant', 'gids', 'fietsenmaker',
] as const;
export type Rol = (typeof ROLLEN)[number];
/**
 * Wat je aan iemand kunt zien en waar een gesprek dus bij moet passen. `metKind` en `hond`: het kind of de hond is er ook echt bij.
 * `metKind` loopt of zit in een buggy en kan praten; in een `kinderwagen` ligt een baby.
 */
export const KENMERKEN = [
  'rolstoel', 'geleidehond', 'stok', 'gebaren', 'toerist', 'metOuder', 'metKind', 'hond', 'kinderwagen', 'rollator',
] as const;
export type Kenmerk = (typeof KENMERKEN)[number];

export interface Persoon {
  /** Blijft gelijk zolang dit dezelfde figuur is; hierop onthoudt de speler wie het was. */
  id: string;
  leeftijd: Leeftijd;
  aard: Aard;
  afstand?: Afstand;
  rol?: Rol;
  kenmerk?: Kenmerk;
}

/**
 * `buiten` is bij het station, `stad` is verder weg in de straten. `toren` is boven op de toren
 * van de Nieuwe Kerk. In de stad en op de toren kan alleen wat daarvoor geschreven is.
 */
export type Plek = 'perron' | 'hal' | 'trein' | 'buiten' | 'winkel' | 'stalling' | 'stad' | 'toren';
/** Wat er vlakbij te zien is terwijl je praat, of net te zien was. */
export const GEBEURTENISSEN = [
  'rij', 'afval', 'opgeraapt', 'schoonmaken', 'bezet', 'fietsKwijt', 'kaartcontrole', 'zwartrijden', 'fietsdiefstal', 'fietsTerug',
  'kinderwagenTrap', 'wegvraag', 'verloren', 'zitplaats',
] as const;
/**
 * `rij`: wachten bij de zelfscan. `afval`: iemand liet iets vallen. `opgeraapt`: de speler ruimde iets op.
 * `schoonmaken`: er is een schoonmaker bezig. `bezet`: wachten op de wc. `fietsKwijt`: iemand zoekt een fiets.
 * `kaartcontrole`: de conducteur staat voor je en wil je kaartje zien.
 * `zwartrijden`: jij ging zonder in te checken door een poortje en nu spreekt iemand van de NS je aan.
 * `fietsdiefstal`: jij nam de fiets van een ander mee en nu spreekt de politie je aan. `fietsTerug`: de eigenaar van die fiets doet dat.
 * `kinderwagenTrap`: iemand met een kinderwagen staat voor een trap. `wegvraag`: een toerist vraagt jou de weg.
 * `verloren`: jij raapte op wat deze persoon liet vallen. `zitplaats`: jij zit, en deze persoon staat en wil zitten.
 */
export type Gebeurtenis = (typeof GEBEURTENISSEN)[number];
/** Hoe jij zonder in te checken door het poortje kwam. */
export type Zwartgang = 'gesprongen' | 'meegeglipt';
/** Kramen van de weekmarkt in Delft, een voor elke soort waren. Ze staan buiten. */
export const KRAMEN = ['groentekraam', 'kaaskraam', 'broodkraam', 'stofkraam'] as const;
export type Marktkraam = (typeof KRAMEN)[number];
/**
 * Waar iemand achter zit of staat. `ontvangstbalie` en `gemeentebalie` (1 tot en met 12) zijn van de gemeente;
 * `fietswinkel` is de toonbank in de stalling.
 */
export const BALIES = ['reisinfobalie', 'ontvangstbalie', 'gemeentebalie', 'fietswinkel', ...KRAMEN] as const;
export type Balie = (typeof BALIES)[number];
/**
 * Wat er binnen een paar meter staat, op dezelfde verdieping. Een gebouw mag verder weg zijn, als je het maar goed ziet.
 * `hugo`: het standbeeld van Hugo de Groot. `oudStation`: het stationsgebouw van Delft uit 1885.
 */
export const NABIJ = [
  'roltrap', 'trap', 'bank', 'bord', 'terras', 'gracht', 'brug', 'meeuw',
  'orgel', 'hugo', 'stadhuis', 'nieuweKerk', 'oudeKerk', 'duiven', 'kerstboom', 'oudStation', ...BALIES,
] as const;
export type Nabij = (typeof NABIJ)[number];
export type Houding = 'zit' | 'staat' | 'loopt';
/** Wat je iemand echt ziet dragen. */
export const SPULLEN = ['koffer', 'tas', 'bril', 'gitaar'] as const;
export type Spullen = (typeof SPULLEN)[number];
export type Weersoort = 'regen' | 'sneeuw' | 'mist' | 'wind' | 'storm' | 'warm' | 'koud' | 'zon';
export type Feest = 'kerst' | 'koningsdag' | 'oudjaar' | 'nieuwjaar';

/** Alles is optioneel: wat we niet weten, vullen we niet in en noemt niemand. */
export type Slot =
  | 'station' | 'bestemming' | 'spoor' | 'vertrek' | 'tijd' | 'weer' | 'volgendeStop' | 'temperatuur' | 'minuten' | 'oorzaak' | 'kat';
export type Slots = Partial<Record<Slot, string>>;

/** Wanneer een gesprek past. Onbekende gegevens voldoen nooit aan een voorwaarde. */
export interface Voorwaarden {
  /** NS-codes van stations. */
  station?: readonly string[];
  plek?: readonly Plek[];
  /** Vanaf en tot welk uur; `[22, 5]` loopt door na middernacht. */
  uur?: readonly [van: number, tot: number];
  /** Eerste en laatste maand; `[11, 2]` loopt door na nieuwjaar. */
  maand?: readonly [van: number, tot: number];
  weekend?: boolean;
  /** Dagen van de week: 0 is zondag, 5 is vrijdag. */
  dag?: readonly number[];
  weer?: readonly Weersoort[];
  /** Of we van een trein echt weten waar hij heen gaat, hoe laat en van welk spoor. */
  trein?: boolean;
  vertraging?: boolean;
  /** De trein waar het over gaat, rijdt niet. */
  uitval?: boolean;
  drukte?: readonly Drukte[];
  feest?: Feest;
  /** Eerste maandag van de maand, rond de sirenetest van twaalf uur. */
  sirene?: boolean;
  gebeurt?: Gebeurtenis;
  hoe?: Zwartgang;
  bij?: Nabij;
  /** Alleen in een trein die rijdt, of juist een die stilstaat. */
  rijdt?: boolean;
  /** Of we weten waar de kat van Delft vandaag zit. */
  kat?: boolean;
  /** Of de speler is ingecheckt. */
  ingecheckt?: boolean;
  houding?: readonly Houding[];
  /** Of jij zelf zit of staat. */
  speler?: Houding;
  heeft?: Spullen;
  /** Alleen bij iemand met wie je dit gesprek al hebt afgemaakt: `id`, of `id/knoop` voor één bepaald einde. */
  na?: string;
}

export interface Kop {
  over: Onderwerp;
  titel: string;
  leeftijd?: readonly Leeftijd[];
  aard?: readonly Aard[];
  /** Alleen voor wie dit werk doet; reizigers hebben geen rol. */
  rol?: Rol;
  /** Alleen voor iemand bij wie je dit ook ziet. */
  kenmerk?: Kenmerk;
  /** Alleen voor wie haast heeft; al het andere past dan niet. */
  haast?: boolean;
  /** Vertelt niets over iemands leven, dus kan bij iedereen en na elk ander gesprek. */
  los?: boolean;
  als?: Voorwaarden;
}

export interface Keuze {
  tekst: string;
  naar: string;
  /** Wat de ander eerst op juist dit antwoord zegt, ook als meer antwoorden naar dezelfde knoop gaan. */
  reactie?: string;
}

export interface Knoop {
  zegt: readonly string[];
  gezicht: Gezicht;
  gebaar?: Gebaar;
  /** Leeg bij een einde. */
  keuzes: readonly Keuze[];
  /** Bij een einde: wat iemand zegt als je hem later weer ziet. */
  weerzien?: string;
}

export interface Gesprek extends Kop {
  id: string;
  knopen: Readonly<Record<string, Knoop>>;
}

/** Twee mensen die met elkaar praten, om en om. */
export interface Uitwisseling {
  id: string;
  als?: Voorwaarden;
  regels: readonly string[];
}

/** Eén zin die iemand in zichzelf of tegen niemand zegt. */
export interface LosseZin {
  tekst: string;
  als?: Voorwaarden;
}

/** Eigen grapje na de echte omroep. Zonder invulplekken, want alles wordt vooraf ingesproken. */
export interface Omroepgrapje {
  opzet: string;
  /** Komt na een korte stilte. */
  clou?: string;
  plek: readonly ('trein' | 'station')[];
  /** `onderweg` is vlak na het vertrek. Bij `aankomst` is `als.station` het station waar de trein aankomt. */
  bij?: 'welkom' | 'onderweg' | 'aankomst';
  als?: Voorwaarden;
}

export const DIENSTACTIES = ['bestellen', 'betalen', 'ophalen', 'nietBetaald', 'tasVol', 'afvalWeg', 'voordringen'] as const;
/**
 * Iets wat jij doet en waar personeel kort op reageert, zonder dat er een gesprek begint. `nietBetaald`: je loopt weg
 * zonder af te rekenen. `tasVol`: er past niets meer bij. `afvalWeg`: jij gooit iets in de bak.
 */
export type Dienstactie = (typeof DIENSTACTIES)[number];
export type Dienstzinnen = Readonly<Record<Dienstactie, readonly string[]>>;
