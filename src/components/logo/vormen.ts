/** Bovenste ooglid. De y-waarden zakken bij het knipperen; de twee uiteinden blijven staan. */
export const OOG_BOVEN: readonly (readonly [x: number, open: number, dicht: number])[] = [
  [4, 31, 31], [13, 16, 41], [22, 10, 45.5], [32, 10, 45.5], [42, 10, 45.5], [51, 16, 41], [60, 31, 31],
];

export const TREIN = 'M27 19H37A6 6 0 0 1 43 25V36A5 5 0 0 1 38 41H26A5 5 0 0 1 21 36V25A6 6 0 0 1 27 19Z';

/** Eén letter, zoals een pen hem schrijft: in één haal, met vaart in de rechte stukken en rustig door de hoeken. */
export interface Letter {
  readonly haal: string;
  readonly lengte: number;
  /** Waar in de haal de pen omkeert, van 0 tot 1. */
  readonly hoeken: readonly number[];
}

export const LETTERS: readonly Letter[] = [
  { haal: 'M20 19A13 13 0 1 0 20 45A13 13 0 1 0 20 19', lengte: 81.7, hoeken: [] },
  { haal: 'M41 19L51.5 45L62 19', lengte: 56, hoeken: [0.5] },
  { haal: 'M72 27V45', lengte: 18, hoeken: [] },
  {
    haal: 'M92 30.4C90.6 28.1 88.8 27 86.5 27S81.2 29 81.2 31.2C81.2 37.5 92.6 34.2 92.6 40.4C92.6 43.3 90 45 86.8 45S81.8 43.8 80.5 41.5',
    lengte: 42, hoeken: [],
  },
  { haal: 'M102 27V37.6A7.2 7.4 0 0 0 116.4 37.6V27V45', lengte: 62, hoeken: [0.71] },
  { haal: 'M143.6 36A9 9 0 1 0 125.6 36A9 9 0 1 0 143.6 36V27V45', lengte: 83.5, hoeken: [0.785] },
  { haal: 'M153.6 18V45', lengte: 27, hoeken: [] },
];

/** De i krijgt haar punt als het woord af is, net als met een pen. */
export const PUNT_OP_I = { x: 72, y: 19 };
