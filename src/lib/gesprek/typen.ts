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

export interface Persoon {
  /** Blijft gelijk zolang dit dezelfde figuur is; hierop onthoudt de speler wie het was. */
  id: string;
  leeftijd: Leeftijd;
  aard: Aard;
  afstand?: Afstand;
}

export type Plek = 'perron' | 'hal' | 'trein' | 'buiten';
export type Weersoort = 'regen' | 'sneeuw' | 'mist' | 'wind' | 'warm' | 'koud' | 'zon';
export type Feest = 'kerst' | 'koningsdag';

/** Alles is optioneel: wat we niet weten, vullen we niet in en noemt niemand. */
export type Slot = 'station' | 'bestemming' | 'tijd' | 'weer' | 'volgendeStop' | 'temperatuur' | 'minuten';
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
  weer?: readonly Weersoort[];
  vertraging?: boolean;
  drukte?: readonly Drukte[];
  feest?: Feest;
  /** Alleen bij iemand met wie je dit gesprek al hebt afgemaakt. */
  na?: string;
}

export interface Kop {
  over: Onderwerp;
  titel: string;
  leeftijd?: readonly Leeftijd[];
  aard?: readonly Aard[];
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
