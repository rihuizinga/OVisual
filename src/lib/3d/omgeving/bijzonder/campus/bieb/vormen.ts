import type { Punt } from '../../../../spoor/spoorpad';
import { voegSamen, type Vorm } from '../../../../station/basis/vormen';
import type { Maaksel, Plek3, Verf } from '../maaksel';
import { boog, plek, rond } from './plan';

const modellen = new Map<string, Vorm>();

/**
 * Zet een model uit de set van het station op een punt van de plattegrond. Het model staat zelf in `u` en `v`; `draai` komt daar nog bij.
 * Onder dezelfde `naam` maken we het één keer.
 */
export function zet(maak: Maaksel, naam: string, model: () => Vorm[], [u, v]: Punt, y: number, opties: {
  draai?: number; gloed?: number; soort?: Parameters<Maaksel['neem']>[4];
} = {}) {
  const [[x, z], [a, b]] = [plek(u, v), plek(u + 1, v)];
  zetIn(maak, naam, model, [x, y, z], Math.atan2(z - b, a - x) + (opties.draai ?? 0), opties);
}

/** Hetzelfde, maar dan op een plek van de campus zelf. */
export function zetIn(maak: Maaksel, naam: string, model: () => Vorm[], plaats: Plek3, draai: number, { gloed, soort }: {
  gloed?: number; soort?: Parameters<Maaksel['neem']>[4];
} = {}) {
  let vorm = modellen.get(naam);
  if (!vorm) modellen.set(naam, (vorm = voegSamen(model())));
  maak.neem(vorm, plaats, draai, gloed, soort);
}

export const op = ([x, z]: Punt, y: number): Plek3 => [x, y, z];

/** Een blok op de vloer, midden op `u` en `v`. De korte kanten krijgen `kop`. */
export function blok(maak: Maaksel, [u, v]: Punt, [b, d]: Punt, hoog: readonly [number, number], verf: Verf, kop = verf, draai = 0) {
  const [s, c] = [Math.sin(draai), Math.cos(draai)];
  const hoek = (p: number, q: number) => plek(u + p * b * c - q * d * s, v + p * b * s + q * d * c);
  const [nw, no, zo, zw] = [hoek(-1, -1), hoek(1, -1), hoek(1, 1), hoek(-1, 1)];
  maak.muur(zw, zo, hoog, verf, [0.9, 0.35]);
  maak.muur(no, nw, hoog, verf, [0.9, 0.35]);
  maak.muur(zo, no, hoog, kop);
  maak.muur(nw, zw, hoog, kop);
  maak.dek([nw, no, zo, zw], () => hoog[1], kop);
}

/** Plat stuk van een ring, van en tot een hoek in graden. */
export function ringstuk(maak: Maaksel, y: number, [van, tot]: readonly [number, number], [r0, r1]: readonly [number, number], verf: Verf) {
  const delen = Math.max(1, Math.round((tot - van) / 9));
  const [binnen, buiten] = [boog(van, tot, r0, delen), boog(van, tot, r1, delen)];
  for (let i = 0; i < delen; i++) {
    maak.dek([binnen[i]!, buiten[i]!, buiten[i + 1]!, binnen[i + 1]!], () => y, verf);
  }
}

export interface Gat { hoek: readonly [number, number]; straal: readonly [number, number] }
/** Een ronde vloer met een gat in het midden en een gat voor de trap. */
export function ring(maak: Maaksel, y: number, [r0, r1]: readonly [number, number], gat: Gat | null, verf: Verf) {
  if (!gat) return ringstuk(maak, y, [0, 360], [r0, r1], verf);
  const [van, tot] = gat.hoek;
  ringstuk(maak, y, [tot, van + 360], [r0, r1], verf);
  ringstuk(maak, y, [van, tot], [r0, gat.straal[0]], verf);
  ringstuk(maak, y, [van, tot], [gat.straal[1], r1], verf);
}

/** Stukje gebogen wand. */
export function boogwand(maak: Maaksel, [van, tot]: readonly [number, number], r: number, [laag, hoog]: readonly [number,
  number], verf: Verf) {
  const punten = boog(van, tot, r, Math.max(1, Math.round((tot - van) / 9)));
  punten.slice(1).forEach((b, i) => maak.muur(punten[i]!, b, [laag, hoog], verf));
}

/** Hek langs een reeks punten: palen, twee dunne stangen en een leuning. `hoogte` is de vloer op elk punt. */
export function hek(maak: Maaksel, punten: readonly Punt[], hoogte: (i: number) => number, leuning: Verf, staal: Verf) {
  punten.forEach((p, i) => {
    const y = hoogte(i);
    maak.staaf(op(p, y), op(p, y + 1), 0.045, staal);
    const vorige = punten[i - 1];
    if (!vorige) return;
    const eerst = hoogte(i - 1);
    for (const h of [0.35, 0.68]) maak.staaf(op(vorige, eerst + h), op(p, y + h), 0.025, staal);
    maak.staaf(op(vorige, eerst + 1), op(p, y + 1), 0.06, leuning);
  });
}
export const rondHek = (maak: Maaksel, [van, tot]: readonly [number, number], r: number, y: number, leuning: Verf, staal: Verf) =>
  hek(maak, boog(van, tot, r, Math.max(2, Math.round((tot - van) / 15))), () => y, leuning, staal);

/** Een ronde zuil, onder en boven even dik. */
export const zuil = (maak: Maaksel, [u, v]: Punt, r: number, hoog: readonly [number, number], verf: Verf) =>
  maak.kegel(plek(u, v), [hoog[0], r], [hoog[1], r], r > 0.15 ? 24 : 12, verf);
export { rond };
