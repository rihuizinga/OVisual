import type { Metselaar } from '../markt/vorm/metselaar';
import { strook, tegenDeKlok } from '../markt/vorm/sieraad';
import type { Punt2 } from '../markt/vorm/typen';
import { blok, opPlek, plaat, veelhoek } from '../markt/vorm/vormen';
import { HOUT, IJZER, LAMP, PLATDAK } from './kleuren';
import { DEUREN, LUIFEL } from './maten';

/** Slanke zuil met een voet, een ring en een kapiteel. */
function kolom(m: Metselaar, y: number, fijn: boolean) {
  const doorsnede: Punt2[] = [
    [0.2, 0], [0.2, 0.35], [0.11, 0.5], [0.08, 1.1], [0.12, 1.2], [0.075, 1.3], [0.065, y - 0.45], [0.15, y - 0.2], [0.15, y],
  ];
  m.rond(doorsnede, fijn ? 8 : 4, IJZER);
}

/** Gebogen steun tussen de zuil en de balk, met een ring in de hoek. */
function steun(m: Metselaar, kant: number, y: number) {
  const lijn = Array.from({ length: 7 }, (_, i): Punt2 => {
    const h = (i / 6) * (Math.PI / 2);
    return [kant * (0.95 - 0.88 * Math.cos(h)), y - 0.95 + 0.88 * Math.sin(h)];
  });
  plaat(m, strook(lijn, 0.05), -0.025, 0.025, IJZER, true);
  plaat(m, tegenDeKlok(veelhoek(8, 0.14, kant * 0.25, y - 0.22)), -0.02, 0.02, IJZER, true);
}

/** De ijzeren luifel over de hele breedte van het middendeel. */
export function bouwLuifel(m: Metselaar, fijn: boolean) {
  const { half, uit, y, zuilen } = LUIFEL;
  const [begin, rand] = [0.36, uit + 0.35];
  blok(m, [-half, y + 0.08, begin], [half, y + 0.16, rand], PLATDAK);
  m.vlak([[-half, y + 0.08, begin], [half, y + 0.08, begin], [half, y + 0.08, rand], [-half, y + 0.08, rand]], HOUT);
  if (fijn) for (const { x } of DEUREN) blok(m, [x - 0.6, y - 0.02, 1.6], [x + 0.6, y + 0.07, 1.75], LAMP);
  blok(m, [-half, y - 0.12, rand - 0.05], [half, y + 0.26, rand + 0.05], IJZER);
  for (const x of zuilen) {
    m.in(opPlek(x, 0, uit), () => {
      kolom(m, y, fijn);
      if (fijn) m.laag('klein', () => [-1, 1].forEach((kant) => Math.abs(x + kant) < half && steun(m, kant, y)));
    });
    blok(m, [x - 0.05, y - 0.1, begin], [x + 0.05, y + 0.08, rand], IJZER);
  }
  if (!fijn) return;
  // Sierrand van ijzeren kantwerk onder de balk.
  m.laag('klein', () => {
    const aantal = 48;
    const stap = (half * 2) / aantal;
    for (let i = 0; i < aantal; i++) {
      const x = -half + (i + 0.5) * stap;
      plaat(m, [[x - stap * 0.42, y - 0.12], [x, y - 0.32], [x + stap * 0.42, y - 0.12]], rand, rand, IJZER);
    }
  });
}
