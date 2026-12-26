/** Geeft bij elke aanroep een getal van 0 tot 1. */
export type Toeval = () => number;

/** Toeval dat elke keer hetzelfde is, zodat iemand niet van jas wisselt als je terugkomt. */
export function maakToeval(zaad: number): Toeval {
  let stand = zaad;
  return () => {
    stand = (stand * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return stand / 4_294_967_296;
  };
}

/** Ook een vaste reeks, maar beter gemengd: zonder patroon bij veel getallen achter elkaar, zoals in geluid. */
export function maakGemengdToeval(zaad: number): Toeval {
  let stand = zaad >>> 0;
  return () => {
    stand = (stand + 0x6d2b79f5) >>> 0;
    let t = Math.imul(stand ^ (stand >>> 15), stand | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
