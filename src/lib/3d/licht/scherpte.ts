const PROEF = 12;
/** Bij rennen zie je haperen als een beeld langer duurt dan dit. */
const TE_TRAAG_MS = 27;
const STAP = 0.8;
/** Hieronder worden borden en randen zichtbaar wazig op een telefoonscherm. */
const MINSTENS = 1.5;
/** Een telefoon begint al lager; daar mag nog zoveel van af, anders kan hij bij drukte niets inleveren. */
const TELEFOON = 0.8;
/** Een langere pauze is geen traag beeld, maar gewoon even niets te tekenen. */
const PAUZE_MS = 400;
/** Zoveel sneller moet een stapje minder pixels het maken, anders lag het daar niet aan. */
const WINST = 0.93;
/** Zo vaak mag de scherpte terugkomen als het toestel tijd over heeft; vaker zou je zien springen. */
const TERUG = 2;

/**
 * Past de scherpte aan het toestel aan: haalt het beeld het tempo niet, dan een stapje minder pixels. Helpt dat niet,
 * zoals op een telefoon die zelf langzamer tekent om stroom te sparen, dan krijg je de scherpte terug en blijft dat zo.
 * Was het alleen even druk, zoals bij het laden, dan komt de scherpte ook terug.
 */
export function maakScherpte(begin: number) {
  const minstens = begin > MINSTENS ? MINSTENS : Math.min(begin, Math.max(1, begin * TELEFOON));
  let scherpte = begin;
  let vorige = 0;
  let tijden: number[] = [];
  /** Hoe lang een beeld duurde voor de laatste stap, en hoe scherp het toen was. */
  let ervoor: { duur: number; scherpte: number } | null = null;
  let helptNiet = false;
  let terug = TERUG;

  function kies(duur: number): number | null {
    if (helptNiet) return null;
    if (duur < TE_TRAAG_MS) {
      const hoger = Math.min(begin, scherpte / STAP);
      if (scherpte >= begin || terug === 0 || duur * (hoger / scherpte) ** 2 > TE_TRAAG_MS) return null;
      terug--;
      ervoor = null;
      return (scherpte = hoger);
    }
    if (ervoor && duur > ervoor.duur * WINST) {
      helptNiet = true;
      return (scherpte = ervoor.scherpte);
    }
    if (scherpte <= minstens) return null;
    ervoor = { duur, scherpte };
    return (scherpte = Math.max(minstens, scherpte * STAP));
  }

  /**
   * Geeft de nieuwe scherpte als die verandert, anders null. `vlot`: loopt het beeld onafgebroken door? Alleen dan zegt de
   * tijd iets: sta je stil, dan wachten we zelf tussen twee beelden.
   */
  return (nu: number, vlot: boolean): number | null => {
    const duur = nu - vorige;
    vorige = nu;
    if (!vlot || duur > PAUZE_MS) {
      tijden = [];
      return null;
    }
    tijden.push(duur);
    if (tijden.length < PROEF) return null;
    // De middelste telt, zodat één hapering bij het laden niets verandert.
    const midden = tijden.sort((a, b) => a - b)[PROEF / 2]!;
    tijden = [];
    return kies(midden);
  };
}
