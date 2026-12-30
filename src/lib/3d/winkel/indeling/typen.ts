import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Schapsoort } from '@/lib/winkel/producten';
import type { Hindernis, Stand, Vloer, Zitplek } from '../../wereld/typen';
import { ZAKEN } from './zaken';

export type Winkelsoort = 'supermarkt' | 'kiosk' | 'koffie' | 'snacks' | 'bakker' | 'grill' | 'winkel' | 'perronkiosk' | 'drogist'
  | 'burger' | 'sushi' | 'pasta' | 'warenhuis';

/** Hier ga je niet naar binnen: je staat ervoor. */
export const staJeBuiten = (soort: Winkelsoort) => ZAKEN[soort].ervoor !== undefined;
/** Een muur met vakjes, zonder ruimte erachter. */
export const isMuur = (soort: Winkelsoort) => ZAKEN[soort].ervoor === 'muur';

/** Zaken waar je even blijft zitten: warm licht, hout en tafeltjes. */
export const isGezellig = (soort: Winkelsoort) => Boolean(ZAKEN[soort].eten ?? ZAKEN[soort].cafe);

/** Tweede deur in de rechterwand, van en tot in meters achter de voorkant; `lang` is de gang erachter. */
export interface Zijdeur {
  van: number;
  tot: number;
  lang: number;
}

/** Maten in meters. De open voorkant ligt op z = 0 en je loopt naar binnen richting -z; x = 0 is het midden. */
export interface Winkelmaat {
  breed: number;
  diep: number;
  hoog: number;
  soort: Winkelsoort;
  zijdeur?: Zijdeur;
}

export type Meubelsoort =
  | 'koeling' | 'koelwand' | 'schap' | 'fruit' | 'rek' | 'zelfscan' | 'koffie' | 'toonbank' | 'vitrine' | 'achterwand'
  | 'mandjes' | 'tassen' | 'tafel' | 'luikwand' | 'bak' | 'bar' | 'servies' | 'bank' | 'grill';

export interface Meubel {
  id: string;
  soort: Meubelsoort;
  /** Midden van de achterkant op de vloer. */
  x: number;
  z: number;
  /** Waar de voorkant naartoe kijkt: 0 is -z, rechtsom, net als overal in de wereld. */
  hoek: number;
  breed: number;
  diep: number;
  hoog: number;
  /** Wat erin of erop ligt. */
  inhoud?: readonly Schapsoort[];
  /** Toonbank met het koffieapparaat aan het eind in plaats van naast de kassa: dan staat het niet voor je gezicht. */
  apparaatRechts?: true;
}

/** Eén product op een plank: `rijen` naast elkaar en twee achter elkaar. */
export interface Vakplek {
  id: string;
  product: string;
  deur: string | null;
  luik?: true;
  /** Ligt achter de toonbank: dat pakt het personeel voor je. */
  achterBalie?: true;
  /** Hoeveel er in totaal in passen. */
  ruimte: number;
  /** Voorste rij, van links naar rechts; onderkant van het product. */
  voor: readonly (readonly [x: number, y: number, z: number])[];
  /** Verschuiving naar de rij erachter. */
  achter: readonly [dx: number, dz: number];
  hoek: number;
  koel: boolean;
  /** Midden van het prijskaartje. */
  kaartje: readonly [x: number, y: number, z: number];
  /** Waar je staat om erbij te kunnen. */
  sta: Stand;
}

export interface Deurplek {
  id: string;
  /** Scharnier onderaan. */
  x: number;
  y: number;
  z: number;
  hoek: number;
  breed: number;
  hoog: number;
  /** 1 draait links open, -1 rechts. */
  kant: 1 | -1;
  sta: Stand;
}

/** Hal met poortjes tussen de straat en de winkel; links naar binnen, rechts naar buiten. */
export interface Sluis {
  half: number;
  z: number;
  /** Midden en breedte van de doorgang. */
  ingang: readonly [x: number, breed: number];
  uitgang: readonly [x: number, breed: number];
}

/** Glazen voorkant met in het midden een opening van `deur` meter naar elke kant. */
export interface Pui {
  deur: number;
  /** Rek met bosjes bloemen, buiten naast de deur. */
  bloemen: { x: number; z: number; breed: number; diep: number; hoog: number } | null;
}

export interface Indeling extends Winkelmaat {
  pui: Pui | null;
  meubels: readonly Meubel[];
  vakken: readonly Vakplek[];
  deuren: readonly Deurplek[];
  sluis: Sluis | null;
  zelfscan: boolean;
  /** Te bestellen aan de balie. */
  kaart: readonly string[];
  /** Lichtlijnen aan het plafond: evenwijdig aan x of z, met hun plek op de andere as. */
  lijnen: { langs: 'x' | 'z'; op: readonly number[] };
  plekken: Winkelplekken;
  zitplekken: readonly Zitplek[];
  vloeren: readonly Vloer[];
  hindernissen: readonly Hindernis[];
}
