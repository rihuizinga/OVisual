export type Vervoersoort = 'trein' | 'metro' | 'tram' | 'bus';

export interface Halte {
  id: string;
  naam: string;
  plaats: string;
  soorten: Vervoersoort[];
}

export type Moment = 'vertrek' | 'aankomst';

/** Datum en tijd zijn Nederlandse tijd, ongeacht de tijdzone van het apparaat. */
export interface Zoekvraag {
  van: Halte;
  naar: Halte;
  /** JJJJ-MM-DD */
  datum: string;
  /** UU:MM */
  tijd: string;
  moment: Moment;
}
