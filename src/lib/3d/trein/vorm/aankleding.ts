import { bakBij } from '../plan/bakken';
import { randpunten } from '../plan/ramen';
import { SCHERM_M, schermhoogte, type Blok, type Omtrek, type Rek, type Stoelplek, type Trap, type Treinplan } from '../plan/typen';
import { kleur, stof, type Bouwer } from './bouwer';
import { bouwMuurwerk } from './muurwerk';

const TAFEL = stof('#b98f62', -1, 0.3);
const TAFELRAND = kleur('#3a3d41');
const METAAL = kleur('#a7adb4');
const GEEL = kleur('#f2c200');
const BAK = kleur('#7d858e');
const KAST = kleur('#23272d');
const STOF = kleur('#33405e');

/** Houten tafelblad met ronde hoeken en een zachte donkere rand. */
function tafelblad(uit: Bouwer, { langs, opzij, hoogte, maat: [lang, breed, dik] }: Blok) {
  const ring = (extra: number, y: number) =>
    randpunten({ van: langs - lang / 2, tot: langs + lang / 2, onder: opzij - breed / 2, boven: opzij + breed / 2 }, extra)
      .map(([x, z]) => [x, y, z] as const);
  const [top, onder] = [hoogte + dik / 2, hoogte - dik / 2];
  const ringen = [ring(-0.012, top), ring(0, top - 0.008), ring(0, onder + 0.006), ring(-0.012, onder)];
  const midden = [[langs, top, opzij], [langs, onder, opzij]] as const;
  ringen[0]!.forEach((punt, i, eerste) => {
    const n = (i + 1) % eerste.length;
    uit.vlak(midden[0], eerste[n]!, punt, punt, TAFEL);
    uit.vlak(midden[1], ringen[3]![i]!, ringen[3]![n]!, ringen[3]![n]!, TAFELRAND);
    for (let r = 1; r < 4; r++) uit.vlak(ringen[r - 1]![i]!, ringen[r]![i]!, ringen[r]![n]!, ringen[r - 1]![n]!, TAFELRAND);
  });
}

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
  for (const tafel of plan.tafels) {
    const { langs, opzij, hoogte, maat } = tafel;
    tafelblad(uit, tafel);
    const kant = Math.sign(opzij);
    uit.doos([langs, hoogte - 0.06, opzij + kant * (maat[1] / 2 - 0.05)], [maat[0] * 0.5, 0.08, 0.1], METAAL);
  }
  for (const { langs, opzij, hoogte, maat } of [...plan.tafels.map((tafel) => bakBij(tafel, plan)), ...plan.prullenbakken]) {
    uit.doos([langs, hoogte, opzij], maat, BAK);
  }
  for (const { langs, opzij, hoogte, hoog } of plan.palen) uit.paal(langs, opzij, hoogte, hoogte + hoog, GEEL);
  for (const rek of plan.rekken) bouwRek(uit, omtrek, rek);
  for (const { langs, hoogte, opzij, breed } of plan.schermen) {
    uit.doos([langs, hoogte, opzij], [SCHERM_M.dik, breed, schermhoogte(breed)], KAST);
  }
  for (const trap of plan.trappen) bouwLeuningen(uit, trap);
  bouwMuurwerk(uit, omtrek, plan);
  for (const stoel of plan.klapstoelen) klapstoel(uit, stoel);
}
