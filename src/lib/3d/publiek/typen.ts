import type { Gezicht, Plaats, Stand } from '../wereld/typen';
import type { Klapwijze } from './klappen';

/** Het einde van een stuk. Een nieuw nummer betekent: er is net weer iets afgelopen. */
export interface Slot {
  nr: number;
  hoe: Klapwijze;
}

/** Iets waar mensen voor blijven staan: iemand aan de piano, een straatmuzikant of het draaiorgel. */
export interface Optreden {
  plek: Plaats;
  speelt: () => boolean;
  slot: () => Slot | null;
  /** Gaat het zo vaak mis dat niemand meer wil luisteren? */
  slecht?: () => boolean;
}

/** Iemand die luistert. Waar die vandaan komt, maakt voor het klappen niet uit. */
export interface Toehoorder {
  /** Van wie dit is; zo houdt ieder zijn eigen klank en maat. */
  wie: number;
  plek: () => Plaats;
  /** Wie iets vasthoudt, luistert alleen. */
  kanKlappen: boolean;
  /** Is die er al, of nog onderweg? `weg` als die iets anders is gaan doen. */
  stand: () => 'komt' | 'luistert' | 'weg';
  /** Hoe die er nu bij staat; zonder `open` hangen de handen gewoon. */
  toon: (gezicht: Gezicht, open: number | null) => void;
  /** Gaat weer verder met waar die mee bezig was. */
  laatGaan: () => void;
}

/** Wie er mensen heeft om te laten luisteren. */
export interface Zaal {
  /** Vraagt iemand uit de buurt om te komen luisteren, met wie erbij hoort; leeg als er niemand is die tijd heeft. */
  roep: (plek: Plaats, rond: readonly Stand[]) => readonly Toehoorder[];
  /** Zegt iets boven iemands hoofd, als er plaats voor is. */
  zeg: (wie: Toehoorder, tekst: string) => void;
}
