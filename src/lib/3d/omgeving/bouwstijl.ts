/** Wat het Kadaster per gebouw weet en wat voor de gevel telt. */
export interface Gebouwgegevens {
  bouwjaar: number;
  /** In meters boven de grond. */
  hoogte: number;
  glasdak: boolean;
}

/** Nummers zoals `gevelpatroon.ts` ze leest. */
export const BOUWSTIJL = { oudeBaksteen: 0, jarenDertig: 1, naoorlogs: 2, woonwijk: 3, nieuwbouw: 4, glas: 5 } as const;

const HOOGBOUW_M = 28;

/**
 * Van de meeste gebouwen is de gevelkleur nergens vastgelegd; bouwjaar en
 * hoogte zeggen wel welke materialen in die tijd gewoon waren.
 */
export function kiesBouwstijl({ bouwjaar, hoogte }: Gebouwgegevens): number {
  if (bouwjaar < 1920) return BOUWSTIJL.oudeBaksteen;
  if (bouwjaar < 1945) return BOUWSTIJL.jarenDertig;
  if (hoogte > HOOGBOUW_M && bouwjaar >= 1985) return BOUWSTIJL.glas;
  if (bouwjaar < 1975) return BOUWSTIJL.naoorlogs;
  return bouwjaar < 2000 ? BOUWSTIJL.woonwijk : BOUWSTIJL.nieuwbouw;
}
