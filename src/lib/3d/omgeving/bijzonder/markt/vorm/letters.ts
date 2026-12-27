import type { Metselaar } from './metselaar';
import type { Punt2, Verf } from './typen';

/** Hoofdletters als lijnen in een vak van 1 hoog; de breedte staat ervoor. Alleen de letters die we nodig hebben. */
const LETTERS: Readonly<Record<string, readonly [breed: number, ...lijnen: (readonly Punt2[])[]]>> = {
  A: [0.68, [[0, 0], [0.33, 1], [0.66, 0]], [[0.12, 0.34], [0.54, 0.34]]],
  B: [0.58, [[0, 0], [0, 1], [0.36, 1], [0.52, 0.86], [0.52, 0.66], [0.36, 0.53], [0.56, 0.38], [0.56, 0.14], [0.38, 0], [0, 0]],
    [[0, 0.53], [0.36, 0.53]]],
  C: [0.64, [[0.62, 0.82], [0.42, 1], [0.2, 1], [0, 0.76], [0, 0.24], [0.2, 0], [0.42, 0], [0.62, 0.18]]],
  D: [0.62, [[0, 0], [0, 1], [0.34, 1], [0.6, 0.76], [0.6, 0.24], [0.34, 0], [0, 0]]],
  E: [0.52, [[0.5, 0], [0, 0], [0, 1], [0.5, 1]], [[0, 0.52], [0.4, 0.52]]],
  F: [0.5, [[0, 0], [0, 1], [0.5, 1]], [[0, 0.52], [0.4, 0.52]]],
  G: [0.68, [[0.62, 0.82], [0.42, 1], [0.2, 1], [0, 0.76], [0, 0.24], [0.2, 0], [0.46, 0], [0.64, 0.2], [0.64, 0.46], [0.36, 0.46]]],
  H: [0.62, [[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.52], [0.6, 0.52]]],
  I: [0.08, [[0.04, 0], [0.04, 1]]],
  J: [0.42, [[0.4, 1], [0.4, 0.2], [0.24, 0], [0.12, 0], [0, 0.16]]],
  K: [0.6, [[0, 0], [0, 1]], [[0.56, 1], [0, 0.42]], [[0.18, 0.6], [0.6, 0]]],
  L: [0.5, [[0, 1], [0, 0], [0.48, 0]]],
  M: [0.8, [[0, 0], [0, 1], [0.4, 0.3], [0.8, 1], [0.8, 0]]],
  N: [0.64, [[0, 0], [0, 1], [0.62, 0], [0.62, 1]]],
  O: [0.72, [[0.22, 0], [0, 0.24], [0, 0.76], [0.22, 1], [0.48, 1], [0.7, 0.76], [0.7, 0.24], [0.48, 0], [0.22, 0]]],
  P: [0.58, [[0, 0], [0, 1], [0.38, 1], [0.56, 0.86], [0.56, 0.62], [0.38, 0.46], [0, 0.46]]],
  R: [0.6, [[0, 0], [0, 1], [0.38, 1], [0.56, 0.86], [0.56, 0.64], [0.38, 0.5], [0, 0.5]], [[0.3, 0.5], [0.58, 0]]],
  S: [0.56, [[0.52, 0.84], [0.36, 1], [0.16, 1], [0.02, 0.86], [0.02, 0.66], [0.54, 0.36], [0.54, 0.16], [0.38, 0], [0.16, 0], [0, 0.16]]],
  T: [0.6, [[0, 1], [0.6, 1]], [[0.3, 0], [0.3, 1]]],
  U: [0.62, [[0, 1], [0, 0.22], [0.2, 0], [0.42, 0], [0.62, 0.22], [0.62, 1]]],
  W: [0.94, [[0, 1], [0.24, 0], [0.47, 0.8], [0.7, 0], [0.94, 1]]],
  Z: [0.58, [[0, 1], [0.56, 1], [0, 0], [0.58, 0]]],
};
const TUSSEN = 0.24;
const SPATIE = 0.42;

const breedteVan = (letter: string) => (LETTERS[letter]?.[0] ?? SPATIE) + TUSSEN;

/** Schrijft een woord met het midden op `x`, met de onderkant op `y` en vlak voor de muur op `z`. `boog` tilt het midden op. */
export function schrijf(m: Metselaar, tekst: string, { x = 0, y, z, hoog, dik = 0.13, boog = 0 }: {
  x?: number; y: number; z: number; hoog: number; dik?: number; boog?: number;
}, verf: Verf) {
  const letters = [...tekst];
  const breed = letters.reduce((som, letter) => som + breedteVan(letter), -TUSSEN);
  const half = dik / 2;
  let links = -breed / 2;
  for (const letter of letters) {
    const deel = (links * 2) / breed;
    const punt = ([px, py]: Punt2) => [x + (links + px) * hoog, y + (py + boog * (1 - deel * deel)) * hoog] as const;
    const [, ...lijnen] = LETTERS[letter] ?? [0];
    for (const lijn of lijnen) for (let i = 1; i < lijn.length; i++) {
      const [[ax, ay], [bx, by]] = [punt(lijn[i - 1]!), punt(lijn[i]!)];
      const lang = Math.hypot(bx - ax, by - ay);
      const [dx, dy] = [((bx - ax) / lang) * half * hoog, ((by - ay) / lang) * half * hoog];
      m.vlak([
        [ax - dx + dy, ay - dy - dx, z], [bx + dx + dy, by + dy - dx, z], [bx + dx - dy, by + dy + dx, z], [ax - dx - dy, ay - dy + dx, z],
      ], verf);
    }
    links += breedteVan(letter);
  }
}
