import type { Looplaag, Plaats, Vloersoort } from '../wereld/typen';
import type { Doorlopendsoort, Kortsoort } from './soorten/alle';

export type { Kortsoort };
export type Ruimte = 'buiten' | 'hal' | 'ondergronds' | 'trein';
/** Waar een voet op neerkomt: de vloer zelf, of wat erop ligt. */
export type Ondergrond = Looplaag | 'sneeuw';
export type Kanaal = 'omroepen' | 'omgeving' | 'gesprekken';
/** Waar een geluid vandaan komt. In de trein klinkt het perron gedempt, onder de grond hoor je geen vogels. */
export type Zone = 'lucht' | 'station' | 'trein';

/** Een vaste plek, of een functie voor iets dat beweegt. */
export type Plek = Plaats | (() => Plaats);

/** Geluiden met eigen gedrag; de rest staat in `soorten/`. */
export type Bijzonder =
  | 'geroezemoes' | 'roltrap' | 'liftmotor' | 'ventilatie' | 'koffer' | 'stappen' | 'interieur' | 'wind' | 'regen' | 'vogels'
  /** Het zingen van de rails als er een trein aankomt; hoort bij elke trein, dus dat voeg je niet zelf toe. */
  | 'rails'
  /** Klokken en carillon; voeg toe met `voegTorenToe`. */
  | 'toren';

/** Speelt door zolang het ding er is. */
export type Lussoort = Bijzonder | Doorlopendsoort;

/** Waarop iemand loopt; zonder opgave ligt het per persoon vast. */
export type Schoen = 'zool' | 'sneaker' | 'hak' | 'laars';

export interface Lusbron {
  soort: Lussoort;
  /** Zonder plek klinkt het overal om je heen. */
  plek?: Plek;
  /**
   * Aantal mensen bij geroezemoes; snelheid in meters per seconde bij koffer, stappen, interieur en alles wat rijdt;
   * anders van 0 (uit) tot 1.
   */
  sterkte: number | (() => number);
  zone?: Zone;
  /** Van wie of wat het is. Zo klinkt elke koffer anders, en dezelfde koffer steeds gelijk. */
  wie?: string | number;
  /** Waarop iemand loopt; alleen bij stappen. */
  vloer?: Vloersoort;
  laag?: Ondergrond;
  schoen?: Schoen;
  /** Hoe laat het is, in milliseconden; alleen bij een toren. */
  klok?: () => number;
}

export type Treinfamilie = 'sng' | 'slt' | 'flirt' | 'icng' | 'icm' | 'virm' | 'ddz' | 'goederen' | 'onbekend';

/** Een draaiorgel in de wereld. Het orgel bepaalt de maat, zodat de poppen en de muziek gelijk lopen; zie `orgel/orgelstand.ts`. */
export interface Orgelbron {
  /** Midden van het orgel, op de grond. */
  plek: Plek;
  /** Waar de voorkant heen kijkt; 0 is noord, rechtsom, in radialen. */
  hoek?: number;
  speelt: () => boolean;
  /** Tellen sinds het begin van dit wijsje. */
  maat: () => number;
  /** Welk wijsje van `WIJSJES`; laat weg om ze op volgorde te spelen. */
  wijsje?: () => number;
}

export interface Treinbron {
  familie: Treinfamilie;
  /** Voor- en achterkant; het geluid komt van het dichtstbijzijnde stuk trein. */
  kop: () => Plaats;
  staart: () => Plaats;
  /** Echte snelheid in meters per seconde. */
  snelheid: () => number;
  /** Hoeveel er bij jou aankomt, van 0 tot 1: op straat hoor je een trein in de tunnel bijna niet. */
  doorlaat?: () => number;
}

/** Een mens in de wereld. Hieruit komen stappen, een koffer en geroezemoes, zolang die dichtbij genoeg is. */
export interface Klankmens {
  id: string | number;
  plek: Plek;
  /** Echte snelheid; laat weg om die uit de beweging te meten. */
  snelheid?: number;
  vloer?: Vloersoort;
  laag?: Looplaag;
  schoen?: Schoen;
  koffer?: boolean;
  /** Telt mee in het geroezemoes: 1 of `true` is iemand die praat, minder is iemand die alleen wat schuifelt en kucht. */
  praat?: boolean | number;
  /** Zijn stappen komen al van zijn echte voeten, via `voetstap`. */
  eigenVoeten?: boolean;
  inTrein?: boolean;
}

export interface Weerklank {
  /** Van 0 tot 1; bij sneeuw 0, want sneeuw valt stil. */
  regen: number;
  /** In meters per seconde. */
  wind: number;
  /** 0 is nacht, 1 is overdag. */
  daglicht: number;
  /** Van 0 tot 1. */
  hagel?: number;
  /** Hoeveel sneeuw er ligt, van 0 tot 1; dan klinken stappen buiten dof. */
  sneeuw?: number;
}

/** Hoe jij nu beweegt; hieruit komen je voetstappen. */
export interface Loopklank {
  snelheid: number;
  /** Null als je vliegt, zit of staat waar geen vloer is. */
  vloer: Vloersoort | null;
  /** Waar de vloer van is; zonder opgave past het bij de soort. */
  laag?: Looplaag;
  schoen?: Schoen;
  koffer?: boolean;
  /** Kwam er in dit beeld een voet neer? Weet je dat niet, laat het dan weg: dan schatten we je passen naar je snelheid. */
  landt?: boolean;
}

/** Eén stap van iemand anders, op de plek waar zijn voet neerkomt. */
export interface Voetstap extends Pick<Loopklank, 'snelheid' | 'laag' | 'schoen'> {
  vloer: Vloersoort;
  plek: Plaats;
}

/** Hoe iemand praat; per personage steeds dezelfde. */
export interface Stemkleur {
  /** Rond 1; hoger is een hogere stem. */
  hoogte: number;
  /** Lettergrepen per seconde. */
  tempo: number;
  /** Hoe sterk de toon beweegt, van 0 tot 1. */
  zang: number;
}
