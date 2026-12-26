const PROEF = 12;
/** Trager dan dit is altijd te traag. Loopt het beeld onafgebroken door, zoals bij rennen, dan zie je haperen al veel eerder. */
const [TE_TRAAG_MS, TE_TRAAG_VLOT_MS] = [52, 27];
const STAP = 0.8;
const MINSTENS = 1;
/** Een langere pauze is geen traag beeld, maar gewoon even niets te tekenen. */
const PAUZE_MS = 400;
/** Zoveel sneller moet een stapje minder pixels het maken, anders lag het daar niet aan. */
const WINST = 0.93;

/**
 * Past de scherpte aan het toestel aan: haalt het beeld het tempo niet, dan een stapje minder pixels. Helpt dat niet,
 * zoals op een telefoon die zelf langzamer tekent om stroom te sparen, dan krijg je de scherpte één keer terug.
 */
export function maakScherpte(begin: number) {
  let scherpte = begin;
  let vorige = 0;
  let tijden: number[] = [];
  /** Hoe lang een beeld duurde voor de laatste stap. */
  let ervoor = Infinity;
  let helptNiet = false;

  function kies(midden: number, vlot: boolean): number | null {
    if (midden < TE_TRAAG_MS) {
      if (!vlot || helptNiet || midden < TE_TRAAG_VLOT_MS) return null;
      if (ervoor < Infinity && midden > ervoor * WINST) {
        helptNiet = true;
        return (scherpte /= STAP);
      }
    }
    if (scherpte <= MINSTENS) return null;
    ervoor = midden;
    return (scherpte = Math.max(MINSTENS, scherpte * STAP));
  }

  /** Geeft de nieuwe scherpte als die verandert, anders null. `vlot`: loopt het beeld onafgebroken door? */
  return (nu: number, vlot = false): number | null => {
    const duur = nu - vorige;
    vorige = nu;
    if (duur > PAUZE_MS) return null;
    tijden.push(duur);
    if (tijden.length < PROEF) return null;
    // De middelste telt, zodat één hapering bij het laden niets verandert.
    const midden = tijden.sort((a, b) => a - b)[PROEF / 2]!;
    tijden = [];
    return kies(midden, vlot);
  };
}
