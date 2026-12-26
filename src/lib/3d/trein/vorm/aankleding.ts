import type { Omtrek, Rek, Stoelplek, Trap, Treinplan } from '../plan/typen';
import { kleur, type Bouwer } from './bouwer';
import { bouwMuurwerk } from './muurwerk';

const TAFEL = kleur('#c9c5bb');
const METAAL = kleur('#a7adb4');
const GEEL = kleur('#f2c200');
const BAK = kleur('#7d858e');
const DEKSEL = kleur('#3a3f46');
const KAST = kleur('#23272d');
const STOF = kleur('#33405e');

/** Opgeklapte zitting tegen de wand. */
function klapstoel(uit: Bouwer, { langs, opzij, hoogte, kijk }: Stoelplek) {
  const naarWand = -kijk[1];
  uit.doos([langs, hoogte + 0.62, opzij + naarWand * 0.13], [0.44, 0.07, 0.4], STOF);
  uit.doos([langs, hoogte + 1.05, opzij + naarWand * 0.17], [0.44, 0.05, 0.36], STOF);
  uit.doos([langs, hoogte + 0.42, opzij + naarWand * 0.17], [0.4, 0.06, 0.04], METAAL);
}

/** Bagagerek van roosters op steunen, met een donkere voorrand. */
function bouwRek(uit: Bouwer, omtrek: Omtrek, { van, tot, kant, hoogte, diep }: Rek) {
  const stukken = Math.ceil((tot - van) / 2);
  for (let i = 0; i < stukken; i++) {
    const [a, b] = [van + ((tot - van) * i) / stukken, van + ((tot - van) * (i + 1)) / stukken];
    const wand = Math.min(omtrek.breedte(a, hoogte + 0.05), omtrek.breedte(b, hoogte + 0.05)) - 0.01;
    for (let k = 0; k < 4; k++) uit.doos([(a + b) / 2, hoogte, kant * (wand - (diep * (k + 0.5)) / 4)], [b - a, diep / 6, 0.014], METAAL);
    uit.doos([(a + b) / 2, hoogte + 0.015, kant * (wand - diep)], [b - a, 0.025, 0.04], KAST);
    uit.doos([a + 0.04, hoogte - 0.02, kant * (wand - diep / 2)], [0.025, diep, 0.03], KAST);
  }
}

/** Ronde leuning aan beide kanten van een trap, met stijlen op de vloer en steunen ertussen. */
function bouwLeuningen(uit: Bouwer, { begin, richting, links, rechts, lengte, van, naar }: Trap) {
  for (const opzij of [Math.max(links, -1.24) + 0.05, Math.min(rechts, 1.24) - 0.05]) {
    const op = (deel: number, boven: number) => [begin + richting * lengte * deel, van + (naar - van) * deel + boven, opzij] as const;
    uit.buis(op(0, 0.9), op(1, 0.9), GEEL, 0.02);
    for (const deel of [0, 0.5, 1]) uit.buis(op(deel, deel === 0.5 ? 0.1 : 0), op(deel, 0.9), deel === 0.5 ? METAAL : GEEL, 0.016);
  }
}

/** Kleine dingen die je pas van dichtbij ziet. */
export function bouwAankleding(uit: Bouwer, omtrek: Omtrek, plan: Treinplan) {
  for (const { langs, opzij, hoogte, maat } of plan.tafels) {
    uit.doos([langs, hoogte, opzij], maat, TAFEL);
    const kant = Math.sign(opzij);
    uit.doos([langs, hoogte - 0.06, opzij + kant * (maat[1] / 2 - 0.05)], [maat[0] * 0.5, 0.08, 0.1], METAAL);
    // Afvalbakje onder de tafel, tegen de wand.
    const bak = opzij + kant * (maat[1] / 2 - 0.07);
    uit.doos([langs, hoogte - 0.24, bak], [0.2, 0.1, 0.2], BAK);
    uit.doos([langs, hoogte - 0.135, bak], [0.21, 0.11, 0.02], DEKSEL);
  }
  for (const { langs, opzij, hoogte, maat } of plan.prullenbakken) {
    uit.doos([langs, hoogte, opzij], maat, BAK);
    uit.doos([langs, hoogte + maat[2] / 2, opzij], [maat[0] + 0.01, maat[1] + 0.01, 0.03], DEKSEL);
  }
  for (const { langs, opzij, hoogte, hoog } of plan.palen) uit.paal(langs, opzij, hoogte, hoogte + hoog, GEEL);
  for (const rek of plan.rekken) bouwRek(uit, omtrek, rek);
  for (const { langs, hoogte, opzij } of plan.schermen) uit.doos([langs, hoogte, opzij], [0.05, 0.74, 0.21], KAST);
  for (const trap of plan.trappen) bouwLeuningen(uit, trap);
  bouwMuurwerk(uit, omtrek, plan);
  for (const stoel of plan.klapstoelen) klapstoel(uit, stoel);
}
