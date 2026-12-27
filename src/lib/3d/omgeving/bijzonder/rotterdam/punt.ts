import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2 } from '../markt/vorm/typen';
import { DONKER, HOUT, LIJST, SPOT, STAAL, STAALDAK } from './kleuren';
import { DIK_M, doorPunten, GROOT, HOEK, PLOOI, PUNT_ROND, STEILE_WAND, VOETSTUK, VOORGEVEL, WESTGEVEL } from './maten';
import { dek, gericht, kijkrichting, lager, schot, sokkel, strook, tussen } from './vlakken';

const xz = ([x, , z]: Plek3): Punt2 => [x, z];
const [NOK, PUNT, VOET] = [xz(HOEK.nok), xz(HOEK.punt), xz(HOEK.voet)];
const richting = ([ax, az]: Punt2, [bx, bz]: Punt2): Punt2 => {
  const lang = Math.hypot(bx - ax, bz - az);
  return [(bx - ax) / lang, (bz - az) / lang];
};
const LANGS_NOK = richting(NOK, PUNT);
/** Van de steile wand af gezien: naar het plein toe, en de andere kant op naar de trams. */
const NAAR_PLEIN: Plek3 = [-LANGS_NOK[1], 0, LANGS_NOK[0]];
const NAAR_TRAMS: Plek3 = [LANGS_NOK[1], 0, -LANGS_NOK[0]];
const boven = ([x, z]: Punt2): Plek3 => [x, GROOT(x, z), z];
const onder = ([x, z]: Punt2): Plek3 => [x, GROOT(x, z) - DIK_M, z];
const grond = ([x, z]: Punt2): Plek3 => [x, 0, z];
/** Punt tussen a en b waar de donkere voet ophoudt. */
const langs = (a: Plek3, b: Plek3): Plek3 => {
  const deel = VOET_M / b[1];
  return [a[0] + (b[0] - a[0]) * deel, VOET_M, a[2] + (b[2] - a[2]) * deel];
};
const VOET_M = 2.6;

/** De ronde punt: van de voorrand om de hoek naar de nok. */
export const BOCHT: readonly Punt2[] = (() => {
  const [voor, nok] = [richting(PUNT, VOET), richting(PUNT, NOK)];
  const half = Math.acos(voor[0] * nok[0] + voor[1] * nok[1]) / 2;
  const [bx, bz] = richting([0, 0], [voor[0] + nok[0], voor[1] + nok[1]]);
  const ver = PUNT_ROND / Math.sin(half);
  const begin = Math.atan2(-voor[0], voor[1]);
  const draai = Math.PI - 2 * half;
  return Array.from({ length: 8 }, (_, i): Punt2 => {
    const h = begin - (draai * i) / 7;
    return [PUNT[0] + bx * ver + Math.cos(h) * PUNT_ROND, PUNT[1] + bz * ver + Math.sin(h) * PUNT_ROND];
  });
})();

/** Onderkant van de ronding: een stuk langs de onderrand van de band, door de plooi, en dan omlaag langs de houten wand. */
const RONDING_M = 7;
const naar = (van: Plek3, tot: Plek3, meter: number): Plek3 => {
  const deel = meter / Math.hypot(tot[0] - van[0], tot[1] - van[1], tot[2] - van[2]);
  return [van[0] + (tot[0] - van[0]) * deel, van[1] + (tot[1] - van[1]) * deel, van[2] + (tot[2] - van[2]) * deel];
};
const RONDING = BOCHT.map((_, i): Plek3 => {
  const ver = ((2 * i) / (BOCHT.length - 1) - 1) * RONDING_M;
  return naar(PLOOI, ver < 0 ? onder(VOET) : grond(STEILE_WAND.eind), Math.abs(ver));
});

/** De band gaat rond over in de steile wand: het licht verloopt van het ene vlak naar het andere, zonder vouw. */
function bouwRonding(m: Metselaar) {
  const top = BOCHT.map(boven);
  const [band, wand] = [kijkrichting(onder(VOET), top[0]!, RONDING[0]!, [0, -1, 1]), NAAR_PLEIN];
  const normaal = BOCHT.flatMap((_, i) => {
    const deel = i / (BOCHT.length - 1);
    const n = band.map((getal, as) => getal * (1 - deel) + wand[as]! * deel);
    return [...n, ...n];
  });
  const index = BOCHT.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2]);
  m.neem({ plek: top.flatMap((punt, i) => [...punt, ...RONDING[i]!]), normaal, index }, () => STAAL);
}

/** Het grote dakvlak en de stalen band: smal bij de voet, steeds breder naar de punt, en dan de hoek om. */
export function bouwPunt(m: Metselaar) {
  dek(m, [NOK, VOET, ...BOCHT], GROOT, STAALDAK);
  const rand = [VOET, ...BOCHT];
  gericht(m, [onder(VOET), boven(VOET), boven(BOCHT[0]!), RONDING[0]!], [0, -1, 1], STAAL);
  bouwRonding(m);
  // Een smalle glanzende lijst langs de hele buitenrand.
  const om = [...rand, NOK];
  om.slice(1).forEach((punt, i) => schot(m, [om[i]!, punt], lager(GROOT, 0.3), lager(GROOT, -0.08), LIJST));
}

/** De steile wand rechts van het glas: hout tot de rechte vouw boven de voet, daarna staal tot de punt. Voorbij de voet hangt hij vrij. */
export function bouwSteileWand(m: Metselaar) {
  const { begin, eind } = STEILE_WAND;
  const top = boven(BOCHT.at(-1)!);
  gericht(m, [grond(begin), grond(eind), PLOOI, onder(begin)], NAAR_PLEIN, HOUT);
  gericht(m, [grond(eind), top, RONDING.at(-1)!], NAAR_PLEIN, STAAL);
  gericht(m, [grond(eind), top, boven(NOK)], NAAR_TRAMS, STAAL);
  sokkel(m, VOETSTUK, 1.3, DONKER);
}

/** Links loopt het staal smal omlaag naar een donkere, schuine voet, net boven mensenhoogte. */
export function bouwLinkervoet(m: Metselaar) {
  const [, west, zuid] = WESTGEVEL;
  const apex = onder(VOET);
  const achter = tussen(zuid, west, 0.05);
  const opzij: Punt2 = [zuid[0] + 3, zuid[1] - 0.99];
  for (const [ander, kijk] of [[achter, [-1, 0, 0]], [opzij, [0, 0, 1]]] as const) {
    const [a, b] = [langs(grond(zuid), apex), langs(grond(ander), apex)];
    gericht(m, [grond(zuid), grond(ander), b, a], kijk, DONKER);
    gericht(m, [a, b, apex], kijk, STAAL);
  }
}

const ROOSTERS = [[[64, 143.6], [77, 142.6]], [[88, 140.8], [101, 139.8]]] as const satisfies readonly (readonly [Punt2, Punt2])[];

/** Houten plafond: buiten van het glas naar de onderkant van de stalen band, binnen langs het dak tot de nok. */
export function bouwPlafond(m: Metselaar, fijn: boolean) {
  const [links, rechts] = VOORGEVEL;
  gericht(m, [onder(NOK), onder(links), onder(rechts)], [0, -1, 0], HOUT);
  gericht(m, [onder(VOET), onder(links), onder(rechts)], [0, -1, 0], HOUT);
  gericht(m, [onder(VOET), onder(rechts), PLOOI], [0, -1, 0], HOUT);
  const vlak = lager(doorPunten(onder(VOET), onder(rechts), PLOOI), 0.04);
  for (const rooster of ROOSTERS) strook(m, rooster, 1.1, vlak, DONKER, 'onder');
  if (!fijn) return;
  for (let i = 0; i < 9; i++) {
    const [x, z] = tussen([54, 146.2], [112, 136], i / 8);
    strook(m, [[x - 0.12, z], [x + 0.12, z]], 0.24, vlak, SPOT, 'onder');
  }
}
