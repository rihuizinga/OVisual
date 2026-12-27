import type { Metselaar } from '../markt/vorm/metselaar';
import { strook } from '../markt/vorm/sieraad';
import type { Punt2, Verf } from '../markt/vorm/typen';
import { blok, opMuur, opPlek, plaat, veelhoek, zuil } from '../markt/vorm/vormen';
import { ZANDSTEEN } from './kleuren';
import type { Venster } from './raam';

/** Banden natuursteen tussen de baksteen, met een onderbreking bij elk raam. */
export function speklagen(m: Metselaar, van: number, tot: number, hoogten: readonly number[], vensters: readonly Venster[]) {
  for (const y of hoogten) {
    const bezet = vensters.filter((raam) => y + 0.2 > raam.y - 0.25 && y < raam.y + raam.hoog + 0.35)
      .map(({ x, breed }) => [x - breed / 2 - 0.2, x + breed / 2 + 0.2] as const).sort((a, b) => a[0] - b[0]);
    let begin = van;
    for (const [a, b] of [...bezet, [tot, tot] as const]) {
      if (a - begin > 0.1) opMuur(m, [begin, y, 0], [a, y + 0.13, 0.035], ZANDSTEEN);
      begin = Math.max(begin, b);
    }
  }
}

/** Om en om een lange en een korte steen op de hoek van een muur. `kant` 1 is de rechterhoek. */
export function hoekblokken(m: Metselaar, x: number, kant: number, van: number, tot: number) {
  const aantal = Math.round((tot - van) / 0.42);
  const hoog = (tot - van) / aantal;
  for (let i = 0; i < aantal; i++) {
    const lang = i % 2 ? 0.42 : 0.66;
    const [a, b] = kant > 0 ? [x - lang, x + 0.05] : [x - 0.05, x + lang];
    opMuur(m, [a, van + i * hoog + 0.02, 0], [b, van + (i + 1) * hoog - 0.02, 0.07], ZANDSTEEN);
  }
}

/** Halve zuil met een voet en een kapiteel; bij `krullen` met de twee rollen van de Ionische orde. */
export function halfzuil(m: Metselaar, x: number, van: number, tot: number, krullen: boolean, fijn: boolean) {
  blok(m, [x - 0.36, van, 0], [x + 0.36, van + 0.5, 0.42], ZANDSTEEN);
  m.in(opPlek(x, van + 0.5, 0.1), () => {
    const h = tot - van - 0.5;
    m.rond([[0.3, 0], [0.3, 0.1], [0.24, 0.18], [0.2, h - 0.5], [0.3, h - 0.2], [0.3, h - 0.14]], fijn ? 10 : 6, ZANDSTEEN);
  });
  blok(m, [x - 0.34, tot - 0.15, 0], [x + 0.34, tot, 0.42], ZANDSTEEN);
  if (!fijn) return;
  m.laag('klein', () => {
    const maat = krullen ? 0.13 : 0.08;
    for (const kant of [-1, 1]) plaat(m, veelhoek(8, maat, x + kant * 0.27, tot - 0.27), 0.12, 0.44, ZANDSTEEN);
  });
}

/** Spitse naald op een blokje, met een bol op de punt. */
export function obelisk(m: Metselaar, x: number, y: number, z: number, hoog: number, fijn: boolean) {
  m.in(opPlek(x, y, z), () => {
    const maat = hoog * 0.13;
    zuil(m, veelhoek(4, maat), 0, hoog * 0.22, ZANDSTEEN);
    zuil(m, veelhoek(4, maat * 0.7), hoog * 0.22, hoog * 0.92, ZANDSTEEN, { krimp: 0.25 });
    if (fijn) m.laag('klein', () => m.in(opPlek(0, hoog * 0.95, 0), () =>
      m.rond([[0.01, -maat * 0.5], [maat * 0.5, 0], [0.01, maat * 0.5]], 6, ZANDSTEEN)));
  });
}

/** Gebeeldhouwde slinger die tussen twee punten hangt. */
export function slinger(m: Metselaar, x: number, y: number, breed: number, verf: Verf = ZANDSTEEN) {
  const lijn = Array.from({ length: 9 }, (_, i): Punt2 => {
    const deel = i / 4 - 1;
    return [x + (deel * breed) / 2, y - 0.24 * (1 - deel * deel)];
  });
  plaat(m, strook(lijn, (deel) => 0.07 + 0.11 * Math.sin(Math.PI * deel)), 0, 0.12, verf);
  for (const kant of [-1, 1]) plaat(m, veelhoek(6, 0.11, x + (kant * breed) / 2, y), 0, 0.14, verf);
}

/** Hek van natuurstenen balusters langs een lijn van plekken `[x, z]`, op hoogte `y`. */
export function balustrade(m: Metselaar, lijn: readonly Punt2[], y: number, fijn: boolean) {
  lijn.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = lijn[i]!;
    const lang = Math.hypot(bx - ax, bz - az);
    const graden = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
    m.in(opPlek((ax + bx) / 2, y, (az + bz) / 2, graden), () => {
      blok(m, [-lang / 2, 0, -0.14], [lang / 2, 0.16, 0.14], ZANDSTEEN);
      blok(m, [-lang / 2, 0.78, -0.13], [lang / 2, 0.92, 0.13], ZANDSTEEN);
      for (const kant of [-1, 1]) blok(m, [(kant * lang) / 2 - 0.16, 0, -0.17], [(kant * lang) / 2 + 0.16, 1.02, 0.17], ZANDSTEEN);
      if (!fijn) return;
      const aantal = Math.max(1, Math.floor((lang - 0.4) / 0.28));
      for (let k = 0; k < aantal; k++) m.in(opPlek((k - (aantal - 1) / 2) * 0.28, 0.16, 0), () =>
        m.rond([[0.05, 0], [0.09, 0.2], [0.045, 0.42], [0.07, 0.62]], 5, ZANDSTEEN));
    });
  });
}
