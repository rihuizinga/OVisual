import { stang, type Verf, type Vorm } from '../../station/basis/vormen';

/** Over deze lengte buigt een stang aan het eind omhoog naar het plafond. */
const BOCHT_M = 0.22;

interface Handstang {
  x: number;
  van: number;
  tot: number;
  hoog: number;
  plafond: number;
  /** Hier hangt hij met een kort stukje aan het plafond. */
  hangt: readonly number[];
}

/** Een stang in de lengte om je aan vast te houden. Hij begint en eindigt in het plafond, nooit los in de lucht. */
export function handstang({ x, van, tot, hoog, plafond, hangt }: Handstang, verf: Verf): Vorm[] {
  return [
    stang([x, hoog, van + BOCHT_M], [x, hoog, tot - BOCHT_M], 0.015, verf, 6),
    stang([x, plafond, van], [x, hoog, van + BOCHT_M], 0.015, verf, 6),
    stang([x, hoog, tot - BOCHT_M], [x, plafond, tot], 0.015, verf, 6),
    ...hangt.map((z) => stang([x, hoog, z], [x, plafond, z], 0.012, verf, 5)),
  ];
}
