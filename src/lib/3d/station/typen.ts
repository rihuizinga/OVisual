import type { Haltevertrek } from '@/services/ov/types';
import type * as THREE from 'three';
import type { Punt } from '../spoor/spoorpad';
import type { Soortnaam } from '../geluid/soorten/alle';
import type { GeplaatsteStalling } from '../fiets';
import type { Stationspiano } from '../piano/zetPiano';
import type { Bak } from '../wereld/afval/afval';
import type { Winkelsoort, Zijdeur } from '../winkel/indeling/typen';
import type { Bedienbaar, Hindernis, Plaats, Stand, Vloer, Zitplek } from '../wereld/typen';

export type Pleksoort =
  | 'ingang'
  | 'incheckpaal'
  | 'poortje'
  | 'kaartautomaat'
  | 'winkel'
  | 'toilet'
  | 'kluis'
  | 'bank'
  | 'wachtplek'
  | 'vertrekbord'
  | 'infozuil'
  | 'informatie'
  | 'trap'
  | 'roltrap'
  | 'lift'
  | 'instap'
  | 'stalling';

/** Vaste plek waar reizigers iets doen of waar een looproute langs komt. De hoek is de kant die je op kijkt. */
export interface Stationsplek extends Stand {
  id: string;
  soort: Pleksoort;
  /** Sporen waar deze plek bij hoort; leeg voor de hal. */
  sporen: readonly string[];
  /** Bij trap, roltrap en lift: welk uiteinde dit is. */
  eind?: 'boven' | 'onder' | 'midden';
  /** Vloer waar je op staat. */
  vloer: string;
  /** Naam van een winkel of uitgang. */
  naam?: string;
  /** De zaak bestaat echt, maar de bron zegt niet waar: deze plek is gekozen. */
  geschat?: boolean;
}

export interface Geluidsbron extends Plaats {
  soort: 'roltrap' | 'draaideur' | 'poortje' | 'hal' | 'omroep' | 'lift' | 'ventilatie' | 'winkel' | 'spoor';
  /** Tot hoe ver je dit hoort, in meters. */
  bereik: number;
  /** Hoe snel het nu draait, in radialen per seconde. */
  tempo?: () => number;
}

/**
 * Lift met een zichtbare cabine. Niveau 0 is de bovenste verdieping. Voor looproutes is er per niveau een vaste vloer
 * `lift:<id>:<niveau>`. Roep de lift, wacht tot `open(niveau)`, stap in, en volg tijdens de rit `hoogte()`.
 */
export interface Lift extends Plaats {
  id: string;
  /** Hoogte van elke verdieping, van boven naar beneden. */
  niveaus: readonly number[];
  /** Zonder oproep rijdt de lift zelf op en neer. */
  roep: (niveau: number) => void;
  /** Is de deur op deze verdieping open? */
  open: (niveau: number) => boolean;
  /** Hoogte van de vloer in de cabine. */
  hoogte: () => number;
}

export interface Stationsperron {
  id: string;
  sporen: readonly string[];
  vlak: readonly Punt[];
  y: number;
}

/** Echte winkel op het station, met de tijden van de bron. */
export interface Stationswinkel {
  id: string;
  naam: string;
  geschat: boolean;
  /** De bron geeft geen tijden: we houden de gewone tijden van een stationswinkel aan. */
  tijdGeschat: boolean;
  /** Dicht is het rolluik beneden. Wie zelf inricht, zet dit ook op de winkelvloer. */
  open: () => boolean;
  /** Wie zelf inricht, zet dit: is er nog iemand binnen, dan blijft het rolluik ook na sluitingstijd omhoog. */
  nogBinnen?: () => boolean;
  /** Welke werkende winkel hier past, of null als die er niet is. */
  soort: Winkelsoort | null;
  /** Kleur van de luifel; geef die als `tint` aan `bouwWinkel`, dan past binnen bij buiten. */
  tint: string;
  /** Vrije ruimte binnen: `plek` is het midden van de open voorkant op de vloer, met `hoek` naar binnen. */
  pand: { plek: Stand; breed: number; diep: number; hoog: number; zijdeur?: Zijdeur };
}

/** Wat er in het station gebruikt wordt, met de naam van de klank die erbij hoort in `geluid/soorten`. */
export type Stationsgebeurtenis = Extract<
  Soortnaam,
  | 'knop' | 'kaartje' | 'kaartpiep' | 'incheck' | 'uitcheck' | 'geweigerd' | 'kluis' | 'watertap' | 'poortje' | 'winkeldeur' | 'liftbel'
  | 'wcDeur' | 'slot' | 'spoelen' | 'zeep' | 'kraan' | 'droger'
>;
/** `sec` staat er alleen bij wat een tijdje doorloopt, zoals een kraan. */
export type Luisteraar = (wat: Stationsgebeurtenis, plek: Plaats, sec?: number) => void;

/** Iemand haalde een poortje open, of mocht er van die kant niet door. `ik` is de speler. */
export type Poortluisteraar = (wat: 'in' | 'uit' | 'geweigerd', poort: string, ik: boolean) => void;

/** De poortjes: dicht tot iemand incheckt. `gaDoor` en `isDoor` passen zo in `maakPoorten`; geef voor de speler `ik` mee. */
export interface Stationspoorten {
  /** Is de speler ingecheckt? */
  ingecheckt: () => boolean;
  /** De speler is weg zonder poortje, bijvoorbeeld weggevlogen: stil uitgecheckt en nergens meer aan de beurt. */
  vergeetReis: () => void;
  /** Wie met de trein aankomt, is misschien op een ander station ingecheckt. Stil: zonder piep, scherm of melding aan `luister`. */
  neemReisOver: (ingecheckt: boolean) => void;
  /** Kaart ervoor, piep, scherm en deurtjes. De kant volgt uit waar iemand nu staat. */
  gaDoor: (poort: Vloer, wie: { plek: Plaats }, ik?: boolean) => void;
  isDoor: (poort: Vloer, wie: { plek: Plaats }, ik?: boolean) => void;
  /** Er ging iemand zonder kaart door: vijf seconden rood. Zonder `knippert` blijft het rustig rood. */
  alarm?: (poort: Vloer, knippert: boolean) => void;
  /** De speler springt nu over een poortje: de deurtjes blijven dan dicht. */
  ikSpring?: (springt: boolean) => void;
  luister: (luister: Poortluisteraar) => () => void;
}

/** Balie met medewerkers. Alle plekken staan op de vloer van de hal; `y` is die vloer, ook bij wie zit. */
export interface Reisbalie {
  /** Hier zit iemand achter het loket, en hier staat soms iemand naast de balie. */
  zit: Stand;
  sta: Stand;
  /** Hier staat wie iets vraagt, met het gezicht naar het loket. */
  loket: Stand;
  /** Hoogte van het werkblad boven de vloer, midden van het toetsenbord en midden van het beeldscherm. */
  blad: number;
  toetsen: Plaats;
  scherm: Plaats;
  /** Zit er nu iemand? */
  open: () => boolean;
  /** De bron geeft geen tijden: we houden de gewone tijden van een stationswinkel aan. */
  tijdGeschat: boolean;
}

/** De toonbank van de fietsenmaker in de stalling. Alle plekken staan op de vloer. */
export interface Fietswinkel {
  /** Hier staat de fietsenmaker, en hier staat wie iets vraagt. */
  sta: Stand;
  loket: Stand;
  /** Is de winkel open? De echte tijden kennen we niet; we houden gewone winkeltijden aan. */
  open: () => boolean;
}

/** De publiekshal van de gemeente, met de plekken waar iemand werkt. Alle plekken staan op de vloer van die hal. */
export interface Gemeentehal {
  /** De balies met een medewerker: waar die zit, waar jij staat, en de stoelen ervoor. */
  balies: readonly { nummer: number; zit: Stand; loket: Stand; stoelen: readonly string[] }[];
  ontvangst: { sta: Stand; loket: Stand };
  /** Hoogte van het werkblad boven de vloer. */
  blad: number;
  /** Werkt er nu iemand? De echte tijden zijn niet bevestigd; we houden gewone kantoortijden aan. */
  open: () => boolean;
  /** De inrichting is er alleen als de speler dichtbij is. */
  staatEr: () => boolean;
  binnen: (plek: Plaats) => boolean;
  /** Aan deze balie mag de speler nu komen, en `praat` als die daar antwoord krijgt. */
  jouwBeurt: () => { balie: number; praat: boolean } | null;
}

/** Eén regel op de vertrekborden. */
export interface Vertrekregel {
  spoor: string;
  /** ISO-tijd. */
  gepland: string;
  verwacht: string;
  bestemming: string;
  via: readonly string[];
  treinsoort: string;
  melding?: string;
}

export interface Stationswereld {
  groep: THREE.Group;
  vloeren: Vloer[];
  hindernissen: Hindernis[];
  zitplekken: Zitplek[];
  plekken: Stationsplek[];
  geluidsbronnen: Geluidsbron[];
  liften: Lift[];
  perrons: Stationsperron[];
  winkels: Stationswinkel[];
  /** Alles wat je kunt aanraken: automaten, paaltjes, liftknoppen, kluisje en watertap. */
  bedienbaar?: Bedienbaar[];
  /** Poortjes om in en uit te checken. Een route erdoor heeft `metKaart` nodig. */
  poorten?: Stationspoorten;
  /** Prullenbakken; meld ze bij de afvalboekhouding aan met `zetBak`. */
  bakken?: Bak[];
  /** Fietsenstalling, om door te geven aan `maakFietsen`; `rijdbaar` geldt ook voor de helling naar de straat. */
  stalling?: GeplaatsteStalling;
  /** Een piano waar je zelf op kunt spelen; geef hem aan `maakPiano`. */
  piano?: Stationspiano;
  /** Balie Reisinformatie, voor wie er medewerkers neerzet. */
  informatie?: Reisbalie;
  /** Publiekshal van de gemeente, alleen in Delft. */
  gemeente?: Gemeentehal;
  /** Fiets & Service, alleen in Delft. */
  fietswinkel?: Fietswinkel;
  /** Open vloer waar een schoonmaker kan dweilen, op volgorde van een ronde; geef dit aan `volgendeKlus`. */
  vloerplekken?: Plaats[];
  /** Alleen bij een station dat uit de kaart is gebouwd. */
  gemist?: Gemist;
  /** Hoor wat er gebruikt wordt en waar, voor het geluid. Geeft terug hoe je stopt met luisteren. */
  bijGebeurtenis?: (luister: Luisteraar) => () => void;
  /** Openingen in de straat; de grond moet daar ook open zijn. */
  gaten: Punt[][];
  /** Openingen waar je beneden gewoon buiten staat, zoals op de lage kade in Delft. */
  openlucht?: Punt[][];
  /** Gebouwen op de kaart die dit station zelf tekent; laat de versie van het Kadaster hier weg. */
  vervangt: Punt[][];
  /** Hoogte van de groep waar het perron op `PERRON_Y` ligt. */
  basis: number;
  /** Rijlijnen van de treinsporen, in meters rond het station. */
  sporen: Punt[][];
  /** Opent de deur op deze plek, voor een reiziger; voor de speler gaat dat vanzelf. Een poortje opent met `poorten.gaDoor`. */
  openDeur: (x: number, z: number) => void;
  /** Waar iedereen behalve de speler nu is, elk beeld opnieuw. Een draaideur loopt met hen mee; zonder draait hij op looptempo. */
  zetMensen?: (mensen: readonly Plaats[]) => void;
  /** Zet echte vertrektijden op de borden. Tot die tijd staat er dat ze niet bekend zijn; bij een lege lijst dat er geen trein gaat. */
  zetVertrekken: (regels: readonly Vertrekregel[]) => void;
  /** Zet echte vertrektijden van de trams op het scherm bij de balie, waar dat er hangt; `null` is niet bekend. */
  zetTrams?: (ritten: readonly Haltevertrek[] | null) => void;
  /** Hoe ver de lampen aan zijn: 0 overdag, 1 in de nacht. */
  zetLampen: (sterkte: number) => void;
  ververs: (sec: number, ik: Plaats) => void;
  beweegt: () => boolean;
  opruimen: () => void;
}

/** Wat een station uit de kaart mist, om na te kijken: perrons zonder weg ernaartoe en liften die nergens passen. */
export interface Gemist {
  perrons: readonly string[];
  liften: readonly string[];
  /** Zaken in de buurt van de hal die er niet in passen zonder ze te verplaatsen. */
  winkels: readonly string[];
}

type Altijd = 'bedienbaar' | 'poorten' | 'bakken' | 'bijGebeurtenis' | 'vloerplekken';

/** Een station dat we zelf hebben uitgewerkt, met dingen om te gebruiken; het gewone station heeft die niet. */
export type UitgewerktStation = Stationswereld & Required<Pick<Stationswereld, Altijd>>;
