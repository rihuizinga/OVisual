type Punt = readonly [lat: number, lng: number];

/** Eén plek waar de gids iets vertelt. Alleen kaartpunten, zodat het in 3D en later ook buiten werkt. */
export interface Halte {
  id: string;
  /** Met lidwoord, zoals "het Prinsenhof". */
  naam: string;
  /** Hier sta je, en hiernaar kijk je. */
  plek: Punt;
  kijk: Punt;
  /** Het id van het gesprek. */
  verhaal: string;
}

export interface Rondleiding {
  /** NS-code van het station waar je begint. */
  station: string;
  naam: string;
  /** Het gesprek waarin de gids vraagt of je meegaat. */
  begin: string;
  haltes: readonly Halte[];
}

/** Zo heten de laatste knopen van een verhaal: door naar de volgende halte, of ophouden. */
export const EINDES = ['verder', 'stoppen'] as const;
export type Einde = (typeof EINDES)[number];
export const isEinde = (knoop: string): knoop is Einde => (EINDES as readonly string[]).includes(knoop);
