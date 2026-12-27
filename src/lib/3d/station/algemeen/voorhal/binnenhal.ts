import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos, platVlak, type Verf } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import { DONKERSTAAL, licht } from '../../onderdelen/verven';
import { hangGevelnaam } from '../hal/gevel';
import type { Ingang } from '../hal/ingangen';
import { zetMuur, type Opening } from './muur';
import type { Voorhal } from './voorhallen';

/** Een schatting: de kaart kent alleen de omtrek. */
export const PLAFOND_M = 6;
export const DEUR_M = 3.6;
/** Onze wanden staan net binnen de muren van het gebouw zelf. */
const BINNEN_M = 0.15;
/** Half zo breed als de doorgang naar het perron. */
export const OPSTAP_HALF_M = 1.7;
const BALK_M = 5;
const PLEISTER: Verf = { kleur: '#e9e4d6', ruw: 0.9 };
const PLINT: Verf = { kleur: '#6d665b', ruw: 0.7 };

/** Balken en lampen onder het plafond. */
function hangLampen(plaats: Bouwplaats, [v0, v1]: Punt, [u0, u1]: Punt, y: number) {
  const aantal = Math.round((u1 - u0) / BALK_M);
  const stap = (u1 - u0) / aantal;
  for (let i = 0; i < aantal; i++) {
    const midden = u0 + stap * (i + 0.5);
    if (i > 0) plaats.lak(doos([v1 - v0, 0.34, 0.26], [(v0 + v1) / 2, y - 0.34, midden - stap / 2], PLEISTER));
    for (const deel of [0.25, 0.75]) plaats.lak(doos([2.6, 0.08, 0.34], [v0 + (v1 - v0) * deel, y - 0.16, midden], licht('#fff0d4', 0.95)));
  }
}

/** Wand met doorgangen, een plint en een donkere omlijsting rond elke doorgang. */
function zetWand(plaats: Bouwplaats, v: number, [u0, u1]: Punt, y: number, gaten: readonly (readonly [number, number])[]) {
  const openingen = gaten.map(([a, b]): Opening => ({ van: a - u0, tot: b - u0, onder: 0, boven: DEUR_M }));
  zetMuur(plaats, 'wand', { van: [v, u0], tot: [v, u1], y, hoog: PLAFOND_M, openingen });
  let begin = u0;
  for (const [a, b] of [...gaten, [u1, u1] as const]) {
    if (a - begin > 0.1) plaats.lak(doos([0.05, 0.16, a - begin], [v, y, (a + begin) / 2], PLINT));
    begin = b;
  }
  for (const [a, b] of gaten) {
    for (const u of [a, b]) plaats.lak(doos([0.3, DEUR_M, 0.12], [v, y, u], DONKERSTAAL));
    plaats.lak(doos([0.3, 0.14, b - a + 0.12], [v, y + DEUR_M, (a + b) / 2], DONKERSTAAL));
  }
}

/** Zo ver steekt een drempel buiten de voorgevel. */
const DREMPEL_M = 0.3;

/**
 * Waar geen straat hoort: onder de hal en de drempels. Twee vloeren op dezelfde hoogte geven een rafelige naad. Het is één vlak, want
 * openingen die elkaar overlappen worden niet allemaal uitgesneden.
 */
export const voorhalomtrek = ({ hal: { v: [v0, v1], u: [u0, u1] }, voorgevel, deuren }: Voorhal): Punt[] => {
  const voor = voorgevel - DREMPEL_M;
  return [[v0, u0], ...deuren.flatMap(([a, b]): Punt[] => [[v0, a], [voor, a], [voor, b], [v0, b]]), [v0, u1], [v1, u1], [v1, u0]];
};

/** Vloer onder de muur door, zodat je van de straat zo de hal in loopt. */
export function legDrempels({ vloeren, stelsel }: Bouwplaats, { hal: { v }, voorgevel, deuren }: Voorhal, y: number) {
  deuren.forEach(([a, b], i) => vloeren.push({
    id: `gang:drempel-${i}`, soort: 'gang', laag: 'steen', hoogte: () => y,
    vlak: rechthoek(voorgevel - DREMPEL_M, a, v[0] + 0.2, b).map((punt) => stelsel.naarWereld(...punt)),
  }));
}

/** Zo ver steekt de luifel uit, en tot zo hoog boven de straat komt het bord met de naam erop. */
const [LUIFEL_M, NAAM_TOT_M] = [3, 6.4];

/** De hal van binnen: wanden, plafond en lampen. De buitenkant van het gebouw hoort bij de omgeving; wij hangen er alleen de naam op. */
export function bouwBinnenhal(plaats: Bouwplaats, voorhal: Voorhal, y: number, ingangen: readonly Ingang[], { naam }: Identiteit) {
  const { hal: { v, u }, deuren, opstapU, voorgevel } = voorhal;
  const [v0, v1, u0, u1] = [v[0] + BINNEN_M, v[1] - BINNEN_M, u[0] + BINNEN_M, u[1] - BINNEN_M];
  plaats.laag = 'boven';
  zetWand(plaats, v0, [u0, u1], y, deuren);
  zetWand(plaats, v1, [u0, u1], y, [[opstapU - OPSTAP_HALF_M, opstapU + OPSTAP_HALF_M]]);
  for (const langs of [u0, u1]) {
    zetMuur(plaats, 'wand', { van: [v0, langs], tot: [v1, langs], y, hoog: PLAFOND_M, openingen: [] });
    plaats.lak(doos([v1 - v0, 0.16, 0.05], [(v0 + v1) / 2, y, langs], PLINT));
  }
  plaats.lak(platVlak(rechthoek(v0, u0, v1, u1), y + PLAFOND_M, PLEISTER));
  hangLampen(plaats, [v0, v1], [u0, u1], y + PLAFOND_M);
  const ingang = ingangen.find(({ graden }) => graden === 270);
  const midden = (deuren[0]![0] + deuren.at(-1)![1]) / 2;
  // Op de voorrand van de luifel, die de omgeving tekent.
  if (naam && ingang) hangGevelnaam(plaats, { ...ingang, v: voorgevel - LUIFEL_M, u: midden }, naam, () => y + NAAM_TOT_M);
}
