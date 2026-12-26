import type { Trede } from '../../wereld/typen';
import { hoogteOp, type Loop } from './helling';

const OPTREDE_M = 0.172;

/** Verdeelt één recht stuk van een trap in gelijke treden. Tekenen en lopen gebruiken dezelfde verdeling. */
export function verdeel([w0, y0]: Loop[number], [w1, y1]: Loop[number]) {
  const aantal = Math.max(2, Math.round((y0 - y1) / OPTREDE_M));
  return { aantal, diep: (w1 - w0) / aantal, hoog: (y0 - y1) / aantal };
}

/** De trede van een vaste trap, `weg` meter vanaf de bovenrand. Op een plat stuk gelden de maten van het dichtstbijzijnde trapdeel. */
export function traptrede(loop: Loop, weg: number): Trede {
  const delen = loop.slice(1).flatMap((tot, i) => (loop[i]![1] === tot[1] ? [] : [{ van: loop[i]!, tot, ...verdeel(loop[i]!, tot) }]));
  const ver = ({ van, tot }: (typeof delen)[number]) => Math.max(van[0] - weg, weg - tot[0], 0);
  const { van, tot, aantal, diep, hoog } = delen.reduce((a, b) => (ver(b) < ver(a) ? b : a));
  const maat = { optrede: hoog, aantrede: diep };
  if (weg < van[0] || weg >= tot[0]) return { hoogte: hoogteOp(loop, weg), ...maat };
  const nummer = Math.min(aantal - 1, Math.floor((weg - van[0]) / diep));
  return { hoogte: van[1] - (nummer + 1) * hoog, ...maat };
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
  const schuin = Math.hypot(w1 - w0, y1 - y0);
  const maat = { optrede: ((y0 - y1) / schuin) * BANDTREDE_M, aantrede: ((w1 - w0) / schuin) * BANDTREDE_M };
  // Ook boven het vlakke stuk telt een trede die er half boven uitsteekt; zo wordt hij ook getekend.
  return { hoogte: hoogte === -Infinity ? hoogteOp(loop, weg) : hoogte, ...maat };
}
