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
  /** Spoor van een trein, of perron van een bus, tram of metro. */
  spoor: string | null;
  spoorGewijzigd: boolean;
  /** Plaats van de halte, als de bron die meldt. */
  plek: Coordinaat | null;
}

/** De lijn van een bus, tram, metro of boot. */
export interface Lijn {
  nummer: string;
  /** Kleur van de vervoerder, als #rrggbb. */
  kleur: string | null;
}

export interface Etappe {
  soort: Vervoersoort | 'boot' | 'lopen';
  /** Bijvoorbeeld "Intercity" of "Sprinter". */
  naam: string;
  /** Alleen bij treinen. */
  ritnummer: string | null;
  lijn: Lijn | null;
  vervoerder: string | null;
  richting: string | null;
  vervalt: boolean;
  drukte: Drukte;
  vertrek: Stopmoment;
  aankomst: Stopmoment;
  tussenstops: Stopmoment[];
  /** De weg op de kaart, als de bron die kent. */
  pad: Coordinaat[];
  /** Alleen bij lopen. */
  meters: number | null;
  /** Kant om uit te stappen, gezien in de rijrichting. */
  uitstapzijde: 'links' | 'rechts' | null;
}

export interface Reis {
  id: string;
  haalbaar: boolean;
  melding: string | null;
  /** Waarom de reis anders loopt, in de woorden van de vervoerder. */
  oorzaak: string | null;
  overstappen: number;
  duurMinuten: number;
  drukte: Drukte;
  etappes: Etappe[];
}

export interface Coordinaat {
  lat: number;
  lng: number;
}

export interface Treinpositie extends Coordinaat {
  ritnummer: string;
  /** km/u */
  snelheid: number | null;
  /** Moment van ophalen; NS meldt geen meettijd per trein. */
  bijgewerkt: string;
}

/** De weg die een trein over het spoor aflegt. */
export interface Ritlijn {
  punten: [lat: number, lng: number][];
  /** Per stop het nummer van het dichtstbijzijnde punt. */
  stops: number[];
}

export type Treinstand = 'op-station' | 'dichtbij' | 'onderweg' | 'vertrokken' | 'onbekend';

export interface Treinstatus {
  stand: Treinstand;
  afstandKm: number | null;
  bijgewerkt: string;
}

export type Vertrekreden = 'werk' | 'storing';

/** Een regel van het vertrekbord op een station. */
export interface Vertrek {
  rit: string;
  naam: string;
  vervoerder: string | null;
  bestemming: string;
  via: string[];
  /** Eerstvolgende grote stop; geeft de rijrichting aan. */
  richting: Coordinaat | null;
  gepland: string;
  verwacht: string;
  spoor: string | null;
  spoorGewijzigd: boolean;
  vervalt: boolean;
  /** Zoals NS ze schrijft. */
  meldingen: string[];
  reden: Vertrekreden | null;
  opStation: boolean;
}

/** Waar een bus of tram nu is, volgens de vervoerder. */
export interface Voertuigplek extends Coordinaat {
  moment: string;
  /** Nummer op het voertuig. */
  wagen: string | null;
  /** Staat hij bij een halte? */
  bijHalte: boolean;
}

/** Een bus of tram die van een halte vertrekt. */
export interface Haltevertrek {
  /** Nummer van de rit bij de planner. */
  rit: string;
  lijn: string;
  /** Kleur van de lijn volgens de vervoerder, als #rrggbb; null als die niet bekend is. */
  kleur: string | null;
  bestemming: string;
  vervoerder: string;
  /** Letter van het perron; null als de bron die niet geeft. */
  perron: string | null;
  soort: 'bus' | 'tram';
  gepland: string;
  /** Gelijk aan `gepland` als er geen actuele informatie is. */
  verwacht: string;
  /** Komt de verwachte tijd uit actuele informatie? */
  live: boolean;
  vervalt: boolean;
  /** Null als hij zijn plek niet doorgeeft. */
  plek: Voertuigplek | null;
}

/** Posities op de trein en het perron: 0 is de linkerkant van de trein, 1 de rechterkant. */
export interface Treindeel {
  nummer: string;
  type: string;
  /** Naam van het zijaanzicht bij NS, op schaal. */
  beeld: string | null;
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

export interface Loopstap {
  /** 'lift' kan ook een hellingbaan zijn: een andere verdieping zonder trap. */
  soort: 'lopen' | 'trap' | 'lift';
  /** Null bij lopen, of als de richting niet zeker is. */
  richting: 'omhoog' | 'omlaag' | null;
  meters: number;
  /** Verdieping volgens OpenStreetMap; 0 is meestal de straat. */
  punten: (Coordinaat & { niveau: number })[];
}

export interface Weer {
  /** ISO-tijdstip van de meting. */
  gemeten?: string;
  omschrijving: string;
  neerslag: 'geen' | 'regen' | 'sneeuw';
  /** Hoe hard het regent of sneeuwt, van 0 tot 1. */
  sterkte: number;
  /** In graden Celsius. */
  temperatuur: number;
  /** Deel van de lucht dat bewolkt is, van 0 tot 1. */
  bewolking: number;
  mist: boolean;
  /** In meter per seconde. */
  wind: number;
}

export interface Looproute {
  meters: number;
  stappen: Loopstap[];
}

export interface Opgang {
  laag: Coordinaat;
  hoog: Coordinaat;
  /** Richting gezien vanaf het perron. */
  richting: 'omhoog' | 'omlaag';
}

export interface Plattegrond {
  station: Coordinaat;
  sporen: { soort: 'trein' | 'tram' | 'metro'; hoogte: number; lijn: [number, number][] }[];
  perrons: { soort: 'trein' | 'tram' | 'metro'; hoogte: number; vlak: [number, number][] }[];
  trappen: { hoogte: number; vlak: [number, number][] }[];
  /** Perrontrappen waarvan de richting zeker is. */
  opgangen: Opgang[];
  kappen: { vlak: [number, number][] }[];
  /** Stopplek van elk spoor, met het nummer op de borden. */
  nummers: { soort: 'trein' | 'tram' | 'metro'; nummer: string; plek: Coordinaat }[];
  /** Looppaden met de verdieping per punt; paden die aansluiten delen exact hetzelfde punt. Een lift heeft per verdieping een punt. */
  paden?: { soort: 'pad' | 'trap' | 'lift'; punten: [lat: number, lng: number, niveau: number][] }[];
  /** Verdieping van de treinperrons in dezelfde telling als `paden`; 0 is de straat. */
  perronniveau?: number;
}

export interface Openingstijd {
  /** 1 is maandag, 7 is zondag. */
  dag: number;
  van: string;
  tot: string;
  /** Sluit pas na middernacht. */
  volgendeDag: boolean;
}

/** Winkel of dienst op een station. */
export interface Voorziening {
  id: string;
  naam: string;
  soort: 'eten' | 'winkel' | 'dienst';
  /** Null als de bron geen plek geeft; verzin die niet zonder dat erbij te zeggen. */
  plek: Coordinaat | null;
  omschrijving: string;
  /** Kleur die de bron bij deze naam geeft, als #rrggbb. */
  kleur: string | null;
  /** Leeg als er geen tijden bekend zijn. */
  uren: Openingstijd[];
}
