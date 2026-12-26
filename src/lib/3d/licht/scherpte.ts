const PROEF = 12;
const TE_TRAAG_MS = 52;
const STAP = 0.8;
const MINSTENS = 1;
/** Een langere pauze is geen traag beeld, maar gewoon even niets te tekenen. */
const PAUZE_MS = 400;

/**
 * Past de scherpte aan het toestel aan: haalt het beeld het tempo niet, dan een
 * stapje minder pixels. Nooit terug omhoog, anders blijft het beeld heen en weer springen.
 */
export function maakScherpte(begin: number) {
  let scherpte = begin;
  let vorige = 0;
  let tijden: number[] = [];

  /** Geeft de nieuwe scherpte als die verandert, anders null. */
  return (nu: number): number | null => {
    const duur = nu - vorige;
    vorige = nu;
    if (scherpte <= MINSTENS || duur > PAUZE_MS) return null;
    tijden.push(duur);
    if (tijden.length < PROEF) return null;
    // De middelste telt, zodat één hapering bij het laden niets verandert.
    const midden = tijden.sort((a, b) => a - b)[PROEF / 2]!;
    tijden = [];
    if (midden < TE_TRAAG_MS) return null;
    scherpte = Math.max(MINSTENS, scherpte * STAP);
    return scherpte;
  };
}
