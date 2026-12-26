/** Vast toevalsgetal van 0 tot 1 bij een tekst of getal: hetzelfde huis ziet er altijd hetzelfde uit. */
export function toeval(sleutel: string, beurt = 0): number {
  let h = 2166136261 ^ beurt;
  for (let i = 0; i < sleutel.length; i++) h = Math.imul(h ^ sleutel.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Kiest naar gewicht uit een lijst. */
export function kies<T>(lijst: readonly (readonly [gewicht: number, waarde: T])[], getal: number): T {
  const totaal = lijst.reduce((som, [gewicht]) => som + gewicht, 0);
  let rest = getal * totaal;
  for (const [gewicht, waarde] of lijst) if ((rest -= gewicht) < 0) return waarde;
  return lijst.at(-1)![1];
}
