import type { Metselaar } from '../markt/vorm/metselaar';
import { kroonlijst, profiel } from '../markt/vorm/profiel';
import { krul, omlijsting, tegenDeKlok, wapen } from '../markt/vorm/sieraad';
import type { Punt2 } from '../markt/vorm/typen';
import { boog, opMuur, opPlek, plaat, schijf, veelhoek } from '../markt/vorm/vormen';
import { GOUD, HOUT, KLOK, STEEN, ZANDSTEEN } from './kleuren';
import { MIDDEN, PAVILJOENTOP } from './maten';
import { obelisk } from './versiering';

/** Gevleugeld wiel, het teken van de spoorwegen. */
function vleugelwiel(m: Metselaar, straal: number) {
  const ring = (maat: number) => veelhoek(12, maat);
  plaat(m, tegenDeKlok(omlijsting(ring(straal * 0.72), straal * 0.28)), 0, 0.12, ZANDSTEEN);
  plaat(m, tegenDeKlok(ring(straal * 0.2)), 0, 0.14, ZANDSTEEN);
  for (let i = 0; i < 3; i++) {
    const h = (i * Math.PI) / 3;
    const [dx, dy, ex, ey] = [Math.cos(h) * straal * 0.8, Math.sin(h) * straal * 0.8, -Math.sin(h) * 0.03, Math.cos(h) * 0.03];
    plaat(m, tegenDeKlok([[dx + ex, dy + ey], [-dx + ex, -dy + ey], [-dx - ex, -dy - ey], [dx - ex, dy - ey]]), 0, 0.08, ZANDSTEEN);
  }
  for (const kant of [-1, 1]) for (let i = 0; i < 3; i++) {
    const [y, lang] = [straal * (0.45 - i * 0.38), straal * (2.5 - i * 0.5)];
    const veer: Punt2[] = [
      [kant * straal, y - straal * 0.16], [kant * lang, y + straal * 0.3],
      [kant * lang * 0.94, y + straal * 0.5], [kant * straal, y + straal * 0.18],
    ];
    plaat(m, tegenDeKlok(veer), 0, 0.09, ZANDSTEEN);
  }
}

/** Versierde top boven de drie grote ramen: de klok, het gevleugelde wiel, krullen en obelisken. */
export function bouwTop(m: Metselaar, fijn: boolean) {
  const { goot } = MIDDEN;
  const [half, schouder, top] = [2.3, 18, 19.3];
  plaat(m, [[-half, goot], [half, goot], [half, schouder], [-half, schouder]], -1, 0.12, STEEN, true);
  profiel(m, kroonlijst(schouder - 0.1, 0.4, 0.35), -half - 0.2, half + 0.2, ZANDSTEEN, 0.12);
  plaat(m, [[-half - 0.1, schouder + 0.3], [half + 0.1, schouder + 0.3], [0, top + 0.5]], -0.6, 0.14, ZANDSTEEN, true);
  m.in(opPlek(0, goot + 1.25, 0.24), () => schijf(m, 0.92, KLOK));
  plaat(m, tegenDeKlok(omlijsting(veelhoek(20, 0.92, 0, goot + 1.25), 0.16)), 0.12, 0.3, ZANDSTEEN);
  for (const kant of [-1, 1]) {
    obelisk(m, kant * 4.4, goot, -0.1, 2.3, fijn);
    opMuur(m, [kant * (half - 0.25) - 0.2, goot, 0.12], [kant * (half - 0.25) + 0.2, schouder - 0.1, 0.26], ZANDSTEEN);
    // Vleugelstuk dat van de lijst naar de schouder omhoog zwiert.
    const zwier: Punt2[] = [
      [half, goot], [half + 1.5, goot], [half + 1.35, goot + 0.55], [half + 0.6, goot + 0.8], [half + 0.25, goot + 1.5], [half, goot + 2.2],
    ];
    plaat(m, tegenDeKlok(zwier.map(([x, y]): Punt2 => [kant * x, y])), -0.4, 0.05, ZANDSTEEN, true);
    if (fijn) m.laag('klein', () => m.in(opPlek(0, 0, 0.05), () => krul(m, kant * (half + 0.95), goot + 0.45, 0.4, -kant, HOUT)));
  }
  if (!fijn) return;
  m.in(opPlek(0, schouder + 0.72, 0.14), () => vleugelwiel(m, 0.3));
  m.in(opPlek(0, top + 0.45, -0.2), () => m.rond([[0.14, 0], [0.2, 0.2], [0.07, 0.4], [0.02, 0.9]], 6, GOUD));
}

/** Top van het paviljoen: het koninklijk wapen boven het raam, en daarboven een kleine nis tussen krullen en obelisken. */
export function bouwPaviljoentop(m: Metselaar, goot: number, fijn: boolean) {
  const { half, hoog } = PAVILJOENTOP;
  const [lijf, schouder] = [half * 0.72, hoog - 1.5];
  plaat(m, [[-lijf, goot], [lijf, goot], [lijf, schouder], [-lijf, schouder]], -2.6, 0.12, STEEN, true);
  profiel(m, kroonlijst(schouder - 0.1, 0.3, 0.26), -lijf - 0.15, lijf + 0.15, ZANDSTEEN, 0.12);
  plaat(m, [[-lijf - 0.1, schouder + 0.2], [lijf + 0.1, schouder + 0.2], [0, hoog + 0.1]], -0.5, 0.14, ZANDSTEEN, true);
  const nis = boog(0, goot + 0.6, 0.9, 1.7, false, 6);
  plaat(m, nis, 0.12, 0.16, KLOK);
  plaat(m, omlijsting(nis, 0.18), 0.12, 0.26, ZANDSTEEN);
  for (const kant of [-1, 1]) {
    obelisk(m, kant * (half + 0.35), goot, 0, 1.6, fijn);
    if (fijn) m.in(opPlek(0, 0, 0), () => krul(m, kant * (lijf + 0.38), goot + 0.42, 0.38, -kant, ZANDSTEEN));
  }
  if (fijn) m.in(opPlek(0, hoog + 0.05, -0.15), () => m.rond([[0.1, 0], [0.16, 0.16], [0.03, 0.4]], 6, ZANDSTEEN));
}

export const bouwWapen = (m: Metselaar, x: number, y: number) =>
  m.in(opPlek(x, y, 0.05), () => wapen(m, 0.85, HOUT, ZANDSTEEN, GOUD));
