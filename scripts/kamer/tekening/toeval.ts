/** Vaste reeks "toevallige" getallen, zodat dezelfde code dezelfde kamer geeft. */
export function maakToeval(zaad: number) {
  let stand = zaad;
  return (van: number, tot: number) => {
    stand = (stand * 16807) % 2147483647;
    return van + ((tot - van) * stand) / 2147483647;
  };
}
export type Toeval = ReturnType<typeof maakToeval>;
