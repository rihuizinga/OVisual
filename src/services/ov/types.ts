export const VERVOERSOORTEN = ['trein', 'metro', 'tram', 'bus'] as const;
export type Vervoersoort = (typeof VERVOERSOORTEN)[number];

export interface Halte {
  id: string;
  naam: string;
  /** Plaats of land, als dat helpt om de halte te herkennen. */
  toelichting: string | null;
  soorten: Vervoersoort[];
}

export type Moment = 'vertrek' | 'aankomst';

export interface Reisopties {
  /** De vervoermiddelen die de reiziger wil gebruiken; altijd minstens één. */
  vervoer: Vervoersoort[];
  zonderTrappen: boolean;
  extraOverstaptijd: boolean;
}

/** Datum en tijd zijn Nederlandse tijd, ongeacht de tijdzone van het apparaat. */
export interface Zoekvraag {
  van: Halte;
  via: Halte | null;
  naar: Halte;
  /** JJJJ-MM-DD */
  datum: string;
  /** UU:MM */
  tijd: string;
  moment: Moment;
  opties: Reisopties;
}

/** Verwachte drukte; "onbekend" als de bron niets meldt. */
export type Drukte = 'rustig' | 'gemiddeld' | 'druk' | 'onbekend';

/** Tijden zijn ISO-tijdstippen in UTC. */
export interface Stopmoment {
  halteId: string;
  halte: string;
  gepland: string;
  verwacht: string;
  spoor: string | null;
  spoorGewijzigd: boolean;
  /** Plaats van de halte, als de bron die meldt. */
  plek: Coordinaat | null;
}

export interface Etappe {
  soort: Vervoersoort | 'lopen';
  /** Bijvoorbeeld "Intercity" of "Sprinter". */
  naam: string;
  ritnummer: string | null;
  vervoerder: string | null;
  richting: string | null;
  vervalt: boolean;
  drukte: Drukte;
  vertrek: Stopmoment;
  aankomst: Stopmoment;
  tussenstops: Stopmoment[];
  /** Kant om uit te stappen, gezien in de rijrichting. */
  uitstapzijde: 'links' | 'rechts' | null;
}

export interface Reis {
  id: string;
  haalbaar: boolean;
  melding: string | null;
  overstappen: number;
  duurMinuten: number;
  drukte: Drukte;
  etappes: Etappe[];
}

export interface Coordinaat {
  lat: number;
  lng: number;
}

export interface VoertuigPositie extends Coordinaat {
  id: string;
  /** De feed voor stad en streek zegt niet altijd of het een bus of tram is. */
  soort: Vervoersoort | 'bus of tram';
  /** Treinnummer of lijnnummer. */
  nummer: string;
  vervoerder: string | null;
  /** km/u */
  snelheid: number | null;
  /** Graden vanaf het noorden, met de klok mee. */
  koers: number | null;
  bijHalte: boolean | null;
  /** Tijdstip van de meting, of van ophalen als de bron dat niet meldt. */
  bijgewerkt: string;
}

export type Treinstand = 'op-station' | 'dichtbij' | 'onderweg' | 'vertrokken' | 'onbekend';

export interface Treinstatus {
  stand: Treinstand;
  afstandKm: number | null;
  bijgewerkt: string;
}

/** Posities op de trein en het perron: 0 is de linkerkant van de trein, 1 de rechterkant. */
export interface Treindeel {
  nummer: string;
  type: string;
  rijtuigen: number;
  begin: number;
  eind: number;
  toilet: boolean;
  toegankelijk: boolean;
  fietsen: boolean;
}

export interface Perronvoorziening {
  soort: 'trap' | 'roltrap' | 'lift';
  positie: number;
}

export interface Perronvak {
  letter: string;
  begin: number;
  eind: number;
}

export interface TreinOpPerron {
  spoor: string | null;
  lengteMeters: number;
  delen: Treindeel[];
  /** Kant waar de voorkant van de trein zit; null als NS dat niet meldt. */
  voorkant: 'links' | 'rechts' | null;
  /** Null als NS voor dit station geen perrongegevens heeft. */
  perron: { voorzieningen: Perronvoorziening[]; vakken: Perronvak[] } | null;
}

export interface Plattegrond {
  station: Coordinaat;
  sporen: { soort: 'trein' | 'tram' | 'metro'; hoogte: number; lijn: [number, number][] }[];
  perrons: { soort: 'trein' | 'tram' | 'metro'; hoogte: number; vlak: [number, number][] }[];
  trappen: { hoogte: number; vlak: [number, number][] }[];
  /** Stopplek van elk spoor, met het nummer op de borden. */
  nummers: { soort: 'trein' | 'tram' | 'metro'; nummer: string; plek: Coordinaat }[];
}
