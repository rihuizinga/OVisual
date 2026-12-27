import type { Loper } from '../../navigatie';

export type Zwartsoort = 'springt' | 'glipt mee';

/** Iemand die zonder kaart door een poortje gaat; zolang dat duurt, loopt die niet volgens de gewone regels. */
export interface Zwartrit {
  soort: Zwartsoort;
  poort: NonNullable<Loper['poort']>;
  fase: 'nadert' | 'erdoor' | 'verder';
  /** Bij het meeglippen: achter wie. */
  achter?: Loper;
  /** Seconden in deze fase. */
  sec: number;
  /** Hoe ver de sprong is, van 0 tot 1, en hoe hard iemand aan kwam lopen. */
  voortgang: number;
  begin: number;
  /** Hoe hard iemand nu loopt. */
  vaart: number;
  gemeld: boolean;
}
