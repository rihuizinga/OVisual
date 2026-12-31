import type * as THREE from 'three';
import type { Punt } from '../spoor/spoorpad';

/**
 * Gedeelde afspraken van de wereld; uitleg in `docs/wereld.md`.
 * Meters rond het station: x oost, y omhoog (0 is de straat), z zuid. Hoek 0 kijkt naar het noorden, rechtsom.
 */
export interface Plaats {
  x: number;
  y: number;
  z: number;
}

/** Wat er op de snelheidsmeter staat. */
export interface Rijmeter {
  kmu: number;
  /** Tot hoever de wijzerplaat loopt. */
  tot: number;
  /** Mag je harder dan gewoon? */
  hard: boolean;
  achteruit: boolean;
}

export interface Stand extends Plaats {
  hoek: number;
}

export type Vloersoort = 'straat' | 'hal' | 'perron' | 'gang' | 'trap' | 'roltrap' | 'lift' | 'deur' | 'trein';

/** Vlak waarop je kunt lopen. Alles wat geen vloer is, is verboden: zo komt niemand op het spoor. */
/** Waar je op loopt; bepaalt hoe een voetstap klinkt. */
export type Looplaag = 'steen' | 'tegel' | 'klinker' | 'asfalt' | 'hout' | 'metaal' | 'tapijt' | 'gras' | 'grind' | 'zand';

/** De trede op één plek van een trap. */
export interface Trede {
  /** Wereldhoogte waar je voet komt; op een bordes en voorbij het begin of eind die van het platte stuk. */
  hoogte: number;
  /** Hoogte en diepte van één trede, van het trapdeel waar je bent of dat het dichtstbij is. */
  optrede: number;
  aantrede: number;
}

export interface Vloer {
  id: string;
  soort: Vloersoort;
  vlak: readonly Punt[];
  gaten?: readonly (readonly Punt[])[];
  /** Zonder opgave klinkt het als steen. */
  laag?: Looplaag;
  /** Hoogte van de vloer op deze plek; een trap loopt schuin. */
  hoogte: (x: number, z: number) => number;
  /** De kaart kent hier een pad zonder treden, maar niet hoe breed het is of hoe hoog het ligt. Dat schatten we. */
  geschat?: true;
  /** Bij een deur: alleen beloopbaar als dit waar is. Zonder functie altijd. */
  open?: () => boolean;
  /** Gaat open als je wacht, zoals een liftdeur. Een route mag erdoor; lopen kan pas als hij open is. */
  wachtbaar?: true;
  /** Een poortje: `richting` is de kant die je op mag, met `beide` ook terug. Dicht is het alleen begaanbaar voor wie `metKaart` loopt. */
  poort?: { richting: Punt; beide?: true };
  /** Bij een trap met echte treden; `hoogte` blijft de schuine lijn over de voorranden. */
  trede?: (x: number, z: number) => Trede;
  /** Meters per seconde die je op een roltrap vanzelf meegaat. Bij een helft van een draaideur ook de enige kant die je op mag. */
  stroom?: Punt;
}

/** Iets wat in de weg staat, zoals een bank of een poortje. */
export interface Hindernis {
  vlak: readonly Punt[];
  van: number;
  tot: number;
  /** Je loopt er niet doorheen, maar je kijkt er wel doorheen: hier hoeft de camera niet voor opzij. */
  glas?: true;
}

export interface Loopwensen {
  /** Liften in plaats van trappen en roltrappen. */
  zonderTrappen?: boolean;
  /** Zit in een rolstoel: geen trap, roltrap of draaideur, en alleen doorgangen van minstens 0,9 meter breed. */
  rolstoel?: true;
  /** Kan inchecken: een dicht poortje gaat voor diegene open. */
  metKaart?: boolean;
  /** Mag over gras, erven en de trambaan als er geen andere weg is. */
  overGrond?: true;
  /** Niet harder dan dit, zoals samen met een gids. */
  tempo?: number;
  /** Is de weg over de straat langer dan zoveel meter, dan mag het bij `overGrond` ook over gras en middenbermen. */
  hoogstens?: number;
}

export interface Navigatie {
  /** Voegt een deel van de wereld toe, zoals een binnenkomende trein. Geeft terug hoe je het weghaalt. */
  voegToe: (deel: { vloeren: readonly Vloer[]; hindernissen?: readonly Hindernis[] }) => () => void;
  /** De vloer onder deze plek, binnen een stap hoogteverschil. */
  vloerBij: (plek: Plaats) => Vloer | null;
  /** De deur op deze plek, ook als die dicht is; null als er geen deur is. */
  deurBij?: (plek: Plaats) => Vloer | null;
  /** Verplaatst iemand; schuift langs randen en obstakels en volgt de hoogte van de vloer. */
  stap: (van: Plaats, dx: number, dz: number, straal?: number) => Plaats;
  /** Veilige weg over vloeren, of null als die niet bekend is. Verzin nooit een route. */
  route: (van: Plaats, naar: Plaats, wensen?: Loopwensen) => Plaats[] | null;
}

export type Gebaar =
  | 'staan' | 'lopen' | 'rennen' | 'vliegen' | 'zitten' | 'praten' | 'luisteren' | 'zwaaien'
  | 'telefoon' | 'koffie' | 'kijken' | 'wachten' | 'fluiten' | 'klappen'
  | 'drukken' | 'pakken' | 'weggooien' | 'handenwassen' | 'schoonmaken' | 'fietsen';

export type Gezicht = 'neutraal' | 'blij' | 'verbaasd' | 'boos' | 'verdrietig';

/** Iemand is omver gereden: hoelang geleden, en met welke vaart die opzij schoof. */
export interface Val {
  sinds: number;
  vx: number;
  vz: number;
}

/** Hoe iemand er nu bij staat; het personage maakt er zelf een vloeiende beweging van. */
export interface Houding extends Stand {
  gebaar: Gebaar;
  /** Echte snelheid in meters per seconde: zo blijven voeten staan waar ze staan. */
  snelheid: number;
  /** Stuur je zelf, dan loop je zoveel radialen rechts van waar je kijkt en de camera er nog niet achter zit. */
  koers?: number;
  gezicht?: Gezicht;
  /** Waar iemand naar kijkt, ten opzichte van het lijf, in radialen. */
  blik?: number;
  /** Zit iemand op iets zonder leuning, dan is dit hoe hoog het is. */
  zitvlak?: Zitplek['zitvlak'];
  /** Net omver gereden; blijft staan tot die persoon weer overeind is. */
  val?: Val | undefined;
}

/** Iets dat bij de wereld hoort en meedraait. */
export interface Werelddeel {
  groep: THREE.Object3D;
  /** `ik` is waar de speler staat, voor detail dichtbij en rust veraf. */
  ververs?: (sec: number, ik: Plaats) => void;
  beweegt?: () => boolean;
  opruimen: () => void;
}

/** Zo hoog is een stoel of bank; personages zakken op deze hoogte. */
export const ZITHOOGTE_M = 0.46;

/** Zitplaats, bank of stoel. `y` is waar je voeten staan, niet de zitting. */
export interface Zitplek extends Stand {
  id: string;
  /** Zonder leuning, zoals een trede of een brede rand: hoe hoog de zitting boven je voeten ligt. */
  zitvlak?: { hoog: number };
  /** Waar je staat voor en na het zitten, als dat niet recht voor de stoel is: aan een tafel stap je er achter uit. */
  uit?: Plaats;
}

/** Wat je met een ding kunt doen, in gewone taal: "Kraan aan", "Deur op slot". */
export interface Handeling {
  id: string;
  naam: string;
  /** Hoe je personage dat doet. */
  gebaar?: Gebaar;
  /** Houdt wat je vasthoudt voor deze scanner, in plaats van ernaar te reiken. Het glas ligt plat, of kijkt met `staand` naar je toe. */
  scan?: () => Plaats & { staand?: boolean };
  doe: () => void;
}

/** Een ding dat reageert als je het aanraakt: kraan, knop, prullenbak, deur. Trein, station en spelers gebruiken hetzelfde. */
export interface Bedienbaar {
  id: string;
  naam: string;
  /** Waar het zit; een functie als het meebeweegt met de trein. */
  plek: () => Plaats;
  /** Waar je moet staan om erbij te kunnen; anders loop je er eerst heen. */
  sta?: () => Stand;
  /** Zo dichtbij moet je zijn, in meters. */
  bereik: number;
  /** Staat het los, zoals een fiets? Dan pak je het van elke kant waar je er recht bij kunt, ook als je niet op `sta` kunt komen. */
  vanElkeKant?: () => boolean;
  /** Alleen wat nu kan. Een bezette wc geeft een lege lijst en een reden. */
  handelingen: () => readonly Handeling[];
  /** Waarom er nu niets kan, bijvoorbeeld "Bezet". */
  reden?: () => string | null;
  /** Is dit nu belangrijker dan de rest, zoals de kassa als je nog moet betalen? */
  eerst?: () => boolean;
  /** Gaat voor alles, en de knop blijft in beeld als je de andere kant op kijkt: opstaan, of een deur die zo dichtgaat. */
  altijd?: true;
  /** De knoppen hangen lager: iemand spreekt je aan, en dan wil je het gezicht zien. */
  laag?: true;
  /** Ben je hier al langs, zoals bij een poortje? Dan gaat de knop weg. */
  voorbij?: () => boolean;
  /** Kan zonder op te staan, zoals praten met wie naast je zit. */
  zittend?: true;
  /** Een stoel of kraam en een mens mogen samen een knop hebben: naast een stoel zit vaak iemand, en achter een kraam staat iemand. */
  samen?: 'stoel' | 'kraam' | 'mens';
}
