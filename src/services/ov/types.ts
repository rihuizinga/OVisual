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
