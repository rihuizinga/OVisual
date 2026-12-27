import type { Metselaar } from '../markt/vorm/metselaar';
import type { Verf } from '../markt/vorm/typen';

/** Rechthoek op één hoogte: links, rechts, achter, voor en hoe hoog. */
export type Ring = readonly [x0: number, x1: number, z0: number, z1: number, y: number];

export const krimp = ([x0, x1, z0, z1]: Ring, naarBinnen: number, y: number): Ring =>
  [x0 + naarBinnen, x1 - naarBinnen, z0 + naarBinnen, z1 - naarBinnen, y];

/** Vier schuine dakvlakken van ring naar ring, van onder naar boven, met een dek op de laatste. */
export function schuin(m: Metselaar, ringen: readonly Ring[], verf: Verf, dek: Verf | null = verf) {
  for (let i = 1; i < ringen.length; i++) {
    const [[a0, a1, b0, b1, y], [c0, c1, d0, d1, h]] = [ringen[i - 1]!, ringen[i]!];
    m.vlak([[a0, y, b1], [a1, y, b1], [c1, h, d1], [c0, h, d1]], verf);
    m.vlak([[a1, y, b1], [a1, y, b0], [c1, h, d0], [c1, h, d1]], verf);
    m.vlak([[a1, y, b0], [a0, y, b0], [c0, h, d0], [c1, h, d0]], verf);
    m.vlak([[a0, y, b0], [a0, y, b1], [c0, h, d1], [c0, h, d0]], verf);
  }
  const [x0, x1, z0, z1, y] = ringen.at(-1)!;
  if (dek) m.vlak([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], dek);
}

/** Mansardekap: eerst steil tot de knik, dan flauw naar de top. */
export function mansarde(m: Metselaar, voet: Ring, { knik, top }: { knik: number; top: number }, verf: Verf, dek: Verf) {
  const steil = krimp(voet, (knik - voet[4]) * 0.55, knik);
  schuin(m, [voet, steil], verf, null);
  schuin(m, [steil, krimp(steil, 2.6, top)], verf, dek);
}

/** Vierkante koepel: de vlakken buigen mee naar binnen. */
export function koepel(m: Metselaar, voet: Ring, tot: number, over: number, verf: Verf, stappen: number) {
  const half = (voet[1] - voet[0]) / 2;
  const ringen = Array.from({ length: stappen + 1 }, (_, i) => {
    const h = (i / stappen) * (Math.PI / 2);
    return krimp(voet, (half - over) * (1 - Math.cos(h)), voet[4] + (tot - voet[4]) * Math.sin(h));
  });
  schuin(m, ringen, verf);
}
