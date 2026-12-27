import type { Stuur } from '../bediening';

/** Draaien met de knoppen gaat met deze snelheid; op de fiets en in de auto is dat het stuur helemaal om. */
const KNOP_DRAAI = 1.4;

/** Kleine bewegingen van je duim sturen heel licht: zo slinger je niet over de weg. */
export function fietsstuur({ opzij, vooruit, rennen }: Stuur, draaien: number): Stuur {
  const uit = Math.max(-1, Math.min(1, opzij + draaien / KNOP_DRAAI));
  return { opzij: uit * Math.sqrt(Math.abs(uit)), vooruit, rennen };
}
