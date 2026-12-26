import type { Plaats, Vloersoort } from '../wereld/typen';

export type Ruimte = 'buiten' | 'hal' | 'ondergronds' | 'trein';
export type Kanaal = 'omroepen' | 'omgeving' | 'gesprekken';
/** Waar een geluid vandaan komt. In de trein klinkt het perron gedempt, onder de grond hoor je geen vogels. */
export type Zone = 'lucht' | 'station' | 'trein';

/** Een vaste plek, of een functie voor iets dat beweegt. */
export type Plek = Plaats | (() => Plaats);

/** `sterkte` betekent per soort iets anders; zie de tabel. */
export type Lussoort =
  /** Aantal mensen in de buurt. */
  | 'geroezemoes'
  /** 0 is stil, 1 draait. */
  | 'roltrap' | 'liftmotor' | 'ventilatie'
  /** Snelheid in meters per seconde. */
  | 'koffer' | 'interieur'
  /** Van 0 tot 1. */
  | 'wind' | 'regen' | 'vogels';

export interface Lusbron {
  soort: Lussoort;
  /** Zonder plek klinkt het overal om je heen. */
  plek?: Plek;
  sterkte: number | (() => number);
  zone?: Zone;
}

export type Treinfamilie = 'sng' | 'slt' | 'flirt' | 'icng' | 'icm' | 'virm' | 'ddz' | 'onbekend';

export interface Treinbron {
  familie: Treinfamilie;
  /** Voor- en achterkant; het geluid komt van het dichtstbijzijnde stuk trein. */
  kop: () => Plaats;
  staart: () => Plaats;
  /** Echte snelheid in meters per seconde. */
  snelheid: () => number;
}

export type Kortsoort =
  | 'liftbel' | 'kaartpiep' | 'poortje' | 'deurpiep' | 'deurOpen' | 'deurDicht';

export interface Weerklank {
  /** Van 0 tot 1; bij sneeuw 0, want sneeuw valt stil. */
  regen: number;
  /** In meters per seconde. */
  wind: number;
  /** 0 is nacht, 1 is overdag. */
  daglicht: number;
}

/** Hoe jij nu beweegt; hieruit komen je voetstappen. */
export interface Loopklank {
  snelheid: number;
  /** Null als je vliegt, zit of staat waar geen vloer is. */
  vloer: Vloersoort | null;
  koffer?: boolean;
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
