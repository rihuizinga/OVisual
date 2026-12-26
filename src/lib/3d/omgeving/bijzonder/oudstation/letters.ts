type Lijn = readonly (readonly [x: number, y: number])[];
interface Letter { breed: number; lijnen: readonly Lijn[] }

/** Zelf bedachte schrijfletters van korte streken: gewone letters zijn 2 hoog, een hoofdletter 4. Geen nagetekend logo. */
const LETTERS: Record<string, Letter> = {
  P: { breed: 3, lijnen: [[[0.7, 0], [0.9, 2], [1.2, 4]], [[0, 3.2], [0.5, 4], [1.6, 4.4], [2.7, 4], [2.9, 3], [2.1, 2.1], [1, 1.9]]] },
  a: { breed: 2.4, lijnen: [[
    [1.8, 1.7], [1.1, 2], [0.3, 1.5], [0.1, 0.7], [0.5, 0], [1.2, 0.2], [1.8, 1.7], [1.7, 0.4], [2, 0], [2.4, 0.4],
  ]] },
  v: { breed: 2.1, lijnen: [[[0, 1.7], [0.4, 2], [0.7, 0.1], [1, 0.1], [1.7, 1.9], [2.1, 1.7]]] },
  r: { breed: 1.8, lijnen: [[[0, 1.4], [0.5, 2], [0.4, 0]], [[0.4, 1], [0.9, 1.8], [1.5, 1.8]]] },
  o: { breed: 2.2, lijnen: [[[1.1, 2], [0.3, 1.5], [0.1, 0.6], [0.7, 0], [1.4, 0.3], [1.7, 1.2], [1.1, 2], [2.2, 1.7]]] },
  t: { breed: 1.7, lijnen: [[[1, 3.6], [0.7, 1.5], [0.7, 0.3], [1.1, 0], [1.7, 0.4]], [[0, 2.5], [1.8, 2.7]]] },
  i: { breed: 1.1, lijnen: [[[0.4, 1.9], [0.3, 0.4], [0.6, 0], [1.1, 0.4]], [[0.5, 2.7], [0.65, 2.95]]] },
};
/** Zoveel stukjes krijgt elke streek, zodat een bocht rond wordt. */
const STUKJES = 3;

/** Vloeiende lijn door alle punten (Catmull-Rom). */
function rond(lijn: Lijn): Lijn {
  const bij = (i: number) => lijn[Math.min(lijn.length - 1, Math.max(0, i))]!;
  return [lijn[0]!, ...lijn.slice(1).flatMap((_, i) => Array.from({ length: STUKJES }, (__, k) => {
    const t = (k + 1) / STUKJES;
    const as = (n: 0 | 1) => {
      const [a, b, c, d] = [bij(i - 1)[n], bij(i)[n], bij(i + 1)[n], bij(i + 2)[n]];
      return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    };
    return [as(0), as(1)] as const;
  }))];
}

/** Zoveel helt het schrift naar rechts. */
const SCHUIN = 0.18;

/** Alle streken van een woord, met links onder als nulpunt, en hoe breed het is. */
export function schrijf(woord: string): { streken: { van: readonly [number, number]; naar: readonly [number, number] }[]; breed: number } {
  let breed = 0;
  const streken = [...woord].flatMap((teken) => {
    const { breed: wijd, lijnen } = LETTERS[teken]!;
    const begin = breed;
    breed += wijd;
    const op = ([x, y]: readonly [number, number]) => [begin + x + y * SCHUIN, y] as const;
    return lijnen.map(rond).flatMap((lijn) => lijn.slice(1).map((punt, i) => ({ van: op(lijn[i]!), naar: op(punt) })));
  });
  return { streken, breed };
}
