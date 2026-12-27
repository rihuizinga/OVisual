/**
 * Indeling van een treindeel, in meters vanaf zijn voorkant: `langs` naar achteren, `opzij` rechts als je van voor naar achter
 * kijkt, `hoogte` boven het spoor. Puur en zonder tekenwerk, zodat het te testen is.
 */
export interface Vlak {
  van: number;
  tot: number;
  onder: number;
  boven: number;
}

export interface Raam extends Vlak {
  /** Hoogte van een dwarsregel, met een klapraampje erboven. */
  regel?: number;
}

export interface Deur extends Vlak {
  bladen: 1 | 2;
  /** Ruiten in de deurbladen. */
  ruiten: Raam[];
}

/** Binnenkant van de bak op deze plek. */
export interface Omtrek {
  /** Halve breedte binnen de wand op deze hoogte; 0 als het daar buiten is. */
  breedte: (langs: number, hoogte: number) => number;
  plafond: (langs: number) => number;
}

export type Klasse = 1 | 2;

export interface Stoelplek {
  langs: number;
  opzij: number;
  /** Hoogte van de vloer onder de stoel. */
  hoogte: number;
  /** Kijkrichting: langs de trein (1 is naar achteren) en opzij. */
  kijk: [langs: number, opzij: number];
  klasse: Klasse;
}

export type Vloernaam = 'balkon' | 'gang' | 'trap' | 'doorgang' | 'deur' | 'toilet' | 'toiletdeur';

/** Rechthoek waarop je loopt; de hoogte loopt recht van `begin` naar `eind`. */
export interface Vloervlak {
  soort: Vloernaam;
  van: number;
  tot: number;
  links: number;
  rechts: number;
  begin: number;
  eind: number;
  /** Zo ver steekt een trap aan beide kanten vlak door, om op de vloer ernaast aan te sluiten. */
  uitloop?: number;
  /** Nummer van het toilet waar deze drempel bij hoort. */
  toilet?: number;
}

/** Hoogte van een vloer op deze plek langs de trein. */
export function vloerhoogte({ van, tot, begin, eind, uitloop = 0 }: Vloervlak, langs: number): number {
  const deel = (langs - van - uitloop) / (tot - van - 2 * uitloop);
  return begin + (eind - begin) * Math.max(0, Math.min(1, deel));
}

/** Stuk vloer met plafond en verlichting erboven; boven een trap is er alleen een plafond. */
export interface Dek {
  van: number;
  tot: number;
  links: number;
  rechts: number;
  vloer: number;
  plafond: number;
  soort: 'balkon' | 'zit' | 'doorgang';
  alleen?: 'vloer' | 'plafond';
}

export interface Trap {
  /** Waar je op het balkon begint, en of je naar achteren (1) of naar voren (-1) loopt. */
  begin: number;
  richting: 1 | -1;
  links: number;
  rechts: number;
  lengte: number;
  van: number;
  naar: number;
}

/** Wand dwars op de trein, eventueel met een doorgang erin. */
export interface Dwarswand {
  langs: number;
  onder: number;
  boven: number;
  links: number;
  rechts: number;
  gat?: { half: number; boven: number };
  /** Windscherm waar je doorheen kijkt. */
  glas?: boolean;
  /** Hangt vrij boven een trap: krijgt dikte en een afgewerkte onderrand. */
  zwevend?: boolean;
}

/** Wand in de lengterichting; de onderkant kan schuin lopen. */
export interface Langswand {
  van: number;
  tot: number;
  opzij: number;
  onder: [number, number];
  boven: [number, number];
  glas?: boolean;
}

export interface Blok {
  langs: number;
  opzij: number;
  hoogte: number;
  /** Maten: langs, opzij, hoog. */
  maat: [number, number, number];
}

export interface Toilet {
  van: number;
  tot: number;
  kant: 1 | -1;
  vloer: number;
  boven: number;
  /** Plek van de wand aan de gangkant. Bij een ruim toilet over het midden heen, en loopt de gang eromheen. */
  wand: number;
  /** Groot genoeg voor een rolstoel, met een verschoontafel. */
  ruim: boolean;
  /** De deuropening. De deur schuift naar achteren weg langs de wand, of vouwt naar binnen als daar te weinig wand is. */
  deur: { van: number; tot: number; vouwt: boolean };
}

export interface Rek {
  van: number;
  tot: number;
  kant: 1 | -1;
  hoogte: number;
  diep: number;
}

/** Kastje van een scherm aan het plafond; een smaller scherm is ook lager. */
export const SCHERM_M = { dik: 0.05, breed: 0.86, hoog: 0.393 };
export const schermhoogte = (breed: number) => (breed * SCHERM_M.hoog) / SCHERM_M.breed;

export interface Scherm {
  langs: number;
  hoogte: number;
  opzij: number;
  /** Kijkrichting: 1 is naar achteren. */
  richting: 1 | -1;
  breed: number;
}

export interface Treinplan {
  lengte: number;
  ramen: Raam[];
  deuren: Deur[];
  /** Hoogte van de vloer bij de deuren. */
  instap: number;
  /** Waar reizigers mogen komen, tussen de cabines. */
  binnen: [van: number, tot: number];
  /** Delen waar de bak tot vlak boven het spoor zakt. */
  verdiept: [van: number, tot: number][];
  /** Doorgangen tussen de bakken. */
  balgen: number[];
  dekken: Dek[];
  trappen: Trap[];
  vloeren: Vloervlak[];
  stoelen: Stoelplek[];
  /** Klapstoelen op balkons en bij fietsplekken. */
  klapstoelen: Stoelplek[];
  tafels: Blok[];
  prullenbakken: Blok[];
  palen: { langs: number; opzij: number; hoogte: number; hoog: number }[];
  rekken: Rek[];
  dwarswanden: Dwarswand[];
  langswanden: Langswand[];
  toiletten: Toilet[];
  schermen: Scherm[];
}
