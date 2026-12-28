import type { Loper } from '../navigatie';
import type { Metgezel } from '../metgezel';
import type { Personagehouding } from '../personage/beweging/beweger';
import type { Treinrit } from './trein/meerijden';
import type { Zwartrit } from './zwart/typen';
import type { Uiterlijk } from '../personage/uiterlijk';
import type { Balie, Nabij } from '@/lib/gesprek';
import type { Gebaar, Gezicht, Plaats, Stand, Zitplek } from '../wereld/typen';

/** Deel van het station: een verdieping of perron, of `BUITEN`. Heet naar de vloer waar de trappen op uitkomen. */
export type Gebied = string;
export const BUITEN: Gebied = 'buiten';
/** De publiekshal van de gemeente. Wie op een trein wacht, komt daar niet. */
export const GEMEENTE: Gebied = 'gemeente';

/**
 * Met de trein mee, net aangekomen, iemand die hier even is om af te spreken of iets te kopen, die bij de gemeente moet zijn,
 * of die gewoon door de stad loopt.
 */
export type Reisdoel = 'vertrekt' | 'komt aan' | 'is er even' | 'gemeente' | 'in de stad';

/** Wat iemand van plan kan zijn; `plannen.ts` zoekt er een echte plek bij. */
export type Doen =
  | 'bord' | 'automaat' | 'balie' | 'zitten' | 'staan' | 'voor de deur' | 'perronbord' | 'perron' | 'vertrek' | 'naar buiten'
  | 'wachten op beurt' | 'gemeentebalie';

/** Eén ding dat iemand doet, met de plek waar dat gebeurt. */
export interface Stap {
  /** In gewone taal, zoals "kijkt op het vertrekbord". */
  naam: string;
  gebied: Gebied;
  doel: Stand;
  zitje?: Zitplek;
  /** Wat iemand daar om de beurt doet. */
  gebaren: readonly Gebaar[];
  duur: number;
  /** Waar de hand heen gaat, zoals bij een kaartautomaat. */
  reik?: Plaats;
  /** Kijkt naar het spoor. Een groepje draait juist naar binnen: dan staat niemand bij de rand. */
  naarSpoor?: boolean;
  /** In de rij met dit nummer: voor een kaartautomaat of de balie. */
  rij?: number;
  /** Na deze stap is iemand weg, zodra niemand het ziet. */
  weg?: boolean;
}

/** Mensen die bij elkaar horen, zoals vrienden of een ouder met een kind. De eerste beslist waar ze heen gaan. */
export interface Gezelschap {
  leden: Reiziger[];
  /** Wie er nu praat, en seconden tot een ander iets zegt. */
  spreker: number;
  beurt: number;
}

/** Iemand staat stil omdat die wordt aangesproken: waar die naar kijkt, en hoe. */
export interface Aandacht {
  voor: Plaats;
  gebaar: Gebaar;
  gezicht: Gezicht;
}

export type Loopfase = 'zoekt weg' | 'loopt' | 'is er';

/** Wie er buiten door de stad loopt, en wat je daar op een plek om je heen ziet. */
export interface Stadsleven {
  mensen: () => readonly Reiziger[];
  bij: (plek: Plaats) => Nabij[];
}

export interface Reiziger {
  readonly nr: number;
  aanwezig: boolean;
  /** Hoort bij de trein zelf en houdt de hele rit dezelfde stoel. */
  passagier?: true;
  /** Werkt hier, en is dus geen reiziger. */
  dienst?: 'conducteur' | 'service' | 'reisinfo' | 'gemeente' | 'markt' | 'politie' | 'gids' | 'fietsenmaker';
  /** Vertelt nu alleen dit verhaal; je hoort bij welke knoop het gesprek eindigde. */
  taak?: { verhaal: string; bijEinde: (knoop: string) => void } | undefined;
  /** Werkt op een vaste plek: welke balie, waar jij staat als je iets vraagt, en of er al een ander geholpen wordt. */
  balie?: { soort: Balie; loket: Stand; bezet: boolean };
  /** Wie dit is; een ander op deze plaats krijgt een ander nummer. */
  wie: number;
  reisdoel: Reisdoel;
  haast: boolean;
  /** Zolang iemand met jou praat. */
  aandacht: Aandacht | null;
  uiterlijk: Uiterlijk;
  /** Wat iemand bij zich heeft naast zijn kleren, zoals een hond of een kinderwagen. */
  bijZich: Metgezel['soort'] | null;
  loper: Loper;
  /** Gewone loopsnelheid; op een trap gaat het rustiger. */
  tempo: number;
  /** Staat stil op een roltrap, of loopt links door. */
  staatOpRoltrap: boolean;
  /** Neemt altijd de lift, bijvoorbeeld met een stok. */
  metLift: boolean;
  stap: Stap | null;
  fase: Loopfase;
  /** Seconden die deze stap nog duurt. */
  nog: number;
  /** 0 is staan, 1 is zitten; daartussen gaat iemand zitten of staat op. */
  zit: number;
  gebaar: Gebaar;
  /** Seconden tot een ander gebaar, en tot iemand een andere kant op kijkt. */
  gebaarNog: number;
  blikNog: number;
  /** Wat iemand hierna nog wil doen, op volgorde. */
  plan: Doen[];
  /** Het spoor waar iemand van vertrekt; leeg voor wie niet met de trein gaat. */
  spoor: string;
  /** De plaats waar iemand heen gaat; null zolang die nog niet gekozen is. */
  naar: string | null;
  /** Zolang iemand in- of uitstapt of in een trein zit. */
  rit: Treinrit | null;
  /** Zolang iemand zonder kaart door een poortje gaat. */
  zwart: Zwartrit | null;
  /** Hoe vaak het lopen naar dit doel al niet lukte. */
  mislukt: number;
  /** Stapt eerst van een trap af waar die niet moet zijn, en zoekt dan opnieuw. */
  omweg: boolean;
  /** Waar iemand staat als die er is; na een duw loopt die daar weer heen. */
  thuis: Plaats;
  gezelschap: Gezelschap | null;
  /** De laatste meters van wie voorop loopt; het gezelschap loopt daar overheen. */
  kruimels: Plaats[];
  /** Waar iemand die meeloopt voor het laatst echt opschoot. */
  vorige: Plaats;
  /** Hoe dicht die al bij zijn plekje in de kring was. */
  dichtst: number;
  /** Loopt langs een eigen route naar zijn gezelschap, en seconden dat die ze al kwijt is. */
  haaltIn: boolean;
  kwijt: number;
  /** Tijd die nog verwerkt moet worden van wie ver weg is. */
  achterstand: number;
  /** Hoeveel tijd er dit beeld voor iemand voorbij is gegaan. */
  stapSec: number;
  houding: Personagehouding;
  /** Staat tussen de camera en de speler, en is daarom even niet getekend. */
  inDeWeg: boolean;
}
