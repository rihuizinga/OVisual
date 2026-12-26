export interface Blad {
  /** Deel van de kroon met blad: 0 is kaal, 1 is vol. */
  vol: number;
  kleuren: readonly string[];
}

const GROEN = ['#3f5229', '#4d6231', '#33441f', '#5c6f3a'];
const JONG = ['#6c803f', '#7b8d48', '#5d7236'];
const HERFST = ['#b5762a', '#c99a3a', '#8f5a26', '#7c7a33'];
const KAAL: Blad = { vol: 0, kleuren: HERFST };

/** Hoe een gewone straatboom er in Nederland bij staat. `maand` is 0 voor januari. */
export function bladIn(maand: number): Blad {
  if (maand <= 2 || maand === 11) return KAAL;
  if (maand === 3) return { vol: 0.5, kleuren: JONG };
  if (maand === 9) return { vol: 0.9, kleuren: HERFST };
  if (maand === 10) return { vol: 0.35, kleuren: HERFST };
  return { vol: 1, kleuren: GROEN };
}
