export const VERVOERSOORTEN = ['trein', 'metro', 'tram', 'bus'] as const;
export type Vervoersoort = (typeof VERVOERSOORTEN)[number];

export interface Halte {
  id: string;
  naam: string;
  plaats: string;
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
