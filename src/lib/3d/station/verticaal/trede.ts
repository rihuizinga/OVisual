import type { Vloer } from '../../wereld/typen';
import { hoogteOp, type Loop } from './helling';

/** De trede onder je voet: hoe hoog hij ligt, hoeveel hij scheelt met de volgende en hoe diep hij is. */
export interface Trede {
  hoogte: number;
  /** Nul op een bordes of een vlak stuk. */
  optrede: number;
  aantrede: number;
}

/** Vloer die op een trap ook weet waar de treden liggen, zodat voeten er recht op landen. */
export type Stationsvloer = Vloer & { trede?: (x: number, z: number) => Trede };

const OPTREDE_M = 0.172;

/** Verdeelt één recht stuk van een trap in gelijke treden. Tekenen en lopen gebruiken dezelfde verdeling. */
export function verdeel([w0, y0]: Loop[number], [w1, y1]: Loop[number]) {
  const aantal = Math.max(2, Math.round((y0 - y1) / OPTREDE_M));
  return { aantal, diep: (w1 - w0) / aantal, hoog: (y0 - y1) / aantal };
}

/** De trede van een vaste trap, `weg` meter vanaf de bovenrand. */
export function traptrede(loop: Loop, weg: number): Trede {
  for (let i = 1; i < loop.length; i++) {
    const [van, tot] = [loop[i - 1]!, loop[i]!];
    if (weg < van[0] || weg >= tot[0]) continue;
    if (van[1] === tot[1]) return { hoogte: van[1], optrede: 0, aantrede: tot[0] - van[0] };
    const { aantal, diep, hoog } = verdeel(van, tot);
    const nummer = Math.min(aantal - 1, Math.floor((weg - van[0]) / diep));
    return { hoogte: van[1] - (nummer + 1) * hoog, optrede: hoog, aantrede: diep };
  }
  return { hoogte: hoogteOp(loop, weg), optrede: 0, aantrede: 1 };
}

/** Diepte van een trede op de band van een roltrap. */
export const BANDTREDE_M = 0.4;

/** Plek op de band na `s` meter: weg en hoogte. */
export function opBand(loop: Loop, s: number): [number, number] {
  let over = s;
  for (let i = 1; i < loop.length; i++) {
    const [[w0, y0], [w1, y1]] = [loop[i - 1]!, loop[i]!];
    const stuk = Math.hypot(w1 - w0, y1 - y0);
    if (over <= stuk) return [w0 + ((w1 - w0) * over) / stuk, y0 + ((y1 - y0) * over) / stuk];
    over -= stuk;
  }
  return [loop.at(-1)![0], loop.at(-1)![1]];
}

/** Hoeveel meter band er ligt tot `weg`; het omgekeerde van `opBand`. */
function bandTot(loop: Loop, weg: number): number {
  let som = 0;
  for (let i = 1; i < loop.length; i++) {
    const [[w0, y0], [w1, y1]] = [loop[i - 1]!, loop[i]!];
    const deel = Math.min(1, Math.max(0, (weg - w0) / (w1 - w0)));
    som += Math.hypot(w1 - w0, y1 - y0) * deel;
  }
  return som;
}

/** De bewegende trede van een roltrap. `gelopen` is hoever de band is doorgeschoven, `lengte` de hele band. */
export function bandtrede(loop: Loop, weg: number, gelopen: number, lengte: number): Trede {
  const begin = ((gelopen % BANDTREDE_M) + BANDTREDE_M) % BANDTREDE_M;
  const bij = Math.round((bandTot(loop, weg) - begin) / BANDTREDE_M);
  let hoogte = -Infinity;
  // Op het schuine stuk liggen treden deels over elkaar; je staat op de bovenste.
  for (const nummer of [bij - 1, bij, bij + 1]) {
    const s = begin + nummer * BANDTREDE_M;
    if (s < 0 || s >= lengte) continue;
    const [w, y] = opBand(loop, s);
    if (Math.abs(w - weg) <= BANDTREDE_M / 2) hoogte = Math.max(hoogte, y);
  }
  const [[w0, y0], [w1, y1]] = [loop[1]!, loop[2]!];
  if (weg <= w0 || weg >= w1 || hoogte === -Infinity) return { hoogte: hoogteOp(loop, weg), optrede: 0, aantrede: BANDTREDE_M };
  const schuin = Math.hypot(w1 - w0, y1 - y0);
  return { hoogte, optrede: ((y0 - y1) / schuin) * BANDTREDE_M, aantrede: ((w1 - w0) / schuin) * BANDTREDE_M };
}
