import type { Omtrek, Stoelplek, Treinplan } from '../plan/typen';
import { kleur, type Bouwer } from './bouwer';

const TAFEL = kleur('#c9c5bb');
const METAAL = kleur('#a7adb4');
const GEEL = kleur('#f2c200');
const BAK = kleur('#7d858e');
const DEKSEL = kleur('#3a3f46');
const KAST = kleur('#23272d');
const STOF = kleur('#43598c');

/** Opgeklapte zitting tegen de wand. */
function klapstoel(uit: Bouwer, { langs, opzij, hoogte, kijk }: Stoelplek) {
  const naarWand = -kijk[1];
  uit.doos([langs, hoogte + 0.62, opzij + naarWand * 0.13], [0.44, 0.07, 0.4], STOF);
  uit.doos([langs, hoogte + 1.05, opzij + naarWand * 0.17], [0.44, 0.05, 0.36], STOF);
  uit.doos([langs, hoogte + 0.42, opzij + naarWand * 0.17], [0.4, 0.06, 0.04], METAAL);
}

/** Kleine dingen die je pas van dichtbij ziet. */
export function bouwAankleding(uit: Bouwer, omtrek: Omtrek, plan: Treinplan) {
  for (const { langs, opzij, hoogte, maat } of plan.tafels) {
    uit.doos([langs, hoogte, opzij], maat, TAFEL);
    const kant = Math.sign(opzij);
    uit.doos([langs, hoogte - 0.06, opzij + kant * (maat[1] / 2 - 0.05)], [maat[0] * 0.5, 0.08, 0.1], METAAL);
  }
  for (const { langs, opzij, hoogte, maat } of plan.prullenbakken) {
    uit.doos([langs, hoogte, opzij], maat, BAK);
    uit.doos([langs, hoogte + maat[2] / 2, opzij], [maat[0] + 0.01, maat[1] + 0.01, 0.03], DEKSEL);
  }
  for (const { langs, opzij, hoogte, hoog } of plan.palen) uit.paal(langs, opzij, hoogte, hoogte + hoog, GEEL);
  for (const { van, tot, kant, hoogte } of plan.rekken) {
    const wand = omtrek.breedte((van + tot) / 2, hoogte + 0.05) - 0.01;
    uit.doos([(van + tot) / 2, hoogte, kant * (wand - 0.16)], [tot - van, 0.32, 0.018], METAAL);
    uit.doos([(van + tot) / 2, hoogte + 0.02, kant * (wand - 0.33)], [tot - van, 0.03, 0.04], KAST);
    for (let langs = van + 0.05; langs < tot; langs += 2) uit.doos([langs, hoogte + 0.05, kant * (wand - 0.16)], [0.02, 0.32, 0.1], METAAL);
  }
  for (const { langs, hoogte, opzij } of plan.schermen) uit.doos([langs, hoogte, opzij], [0.05, 0.74, 0.21], KAST);
  // Handgrepen langs de trap.
  for (const { begin, richting, links, rechts, lengte, van, naar } of plan.trappen) {
    for (const opzij of [Math.max(links, -1.3) + 0.06, Math.min(rechts, 1.3) - 0.06]) {
      const [a, b] = [[begin, van + 0.9, opzij], [begin + richting * lengte, naar + 0.9, opzij]] as const;
      const [a2, b2] = [[a[0], a[1] + 0.035, opzij], [b[0], b[1] + 0.035, opzij]] as const;
      uit.vlak(a, b, b2, a2, GEEL);
    }
  }
  for (const stoel of plan.klapstoelen) klapstoel(uit, stoel);
}
