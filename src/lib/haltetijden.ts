import type { Haltevertrek } from '../services/ov/types.ts';

/** Oude gegevens: de dienstregeling klopt nog, wat er over vertraging werd gezegd niet meer. */
export const alleenGepland = (ritten: readonly Haltevertrek[], nu: number): Haltevertrek[] =>
  ritten.filter(({ gepland }) => Date.parse(gepland) > nu - 60_000)
    .map((rit) => ({ ...rit, verwacht: rit.gepland, live: false, plek: null }));
