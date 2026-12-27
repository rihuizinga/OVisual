import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2 } from '../markt/vorm/typen';
import { DONKER, HOUT, LIJST, SPOT, STAAL, STAALDAK } from './kleuren';
import { DIK_M } from './hal';
import { GROOT, HOEK, PUNT_ROND, STEILE_WAND, VOETSTUK, WESTGEVEL } from './maten';
import { dek, gericht, lager, schot, sokkel, strook, tussen } from './vlakken';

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
const opWand = (meter: number): Punt2 => [
  STEILE_WAND.begin[0] + LANGS_NOK[0] * meter, STEILE_WAND.begin[1] + LANGS_NOK[1] * meter,
];
const boven = ([x, z]: Punt2): Plek3 => [x, GROOT(x, z), z];
const onder = ([x, z]: Punt2): Plek3 => [x, GROOT(x, z) - DIK_M, z];
const grond = ([x, z]: Punt2): Plek3 => [x, 0, z];
/** Hier komen plafond, houten wand en staal bij elkaar in één scherpe vouw. */
const PLOOI = onder(opWand(STEILE_WAND.plooi));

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

/** Het grote dakvlak en de stalen band: smal bij de voet, steeds breder naar de punt, en dan de hoek om. */
export function bouwPunt(m: Metselaar) {
  dek(m, [NOK, VOET, ...BOCHT], GROOT, STAALDAK);
  const rand = [VOET, ...BOCHT];
  gericht(m, [onder(VOET), boven(VOET), boven(BOCHT[0]!), PLOOI], [0, -1, 1], STAAL);
  rand.slice(1).forEach((punt, i) => {
    if (i < BOCHT.length - 1) gericht(m, [boven(punt), boven(BOCHT[i + 1]!), PLOOI], [NAAR_PLEIN[0] * 0.2, -1, 0.6], STAAL);
  });
  // Een smalle glanzende lijst langs de hele buitenrand.
  const om = [...rand, NOK];
  om.slice(1).forEach((punt, i) => schot(m, [om[i]!, punt], lager(GROOT, 0.3), lager(GROOT, -0.08), LIJST));
}

/** De steile wand rechts van het glas: eerst hout, dan staal tot aan de punt. Voorbij de voet hangt hij vrij. */
export function bouwSteileWand(m: Metselaar) {
  const [begin, naad, voet] = [opWand(0), opWand(STEILE_WAND.hout), STEILE_WAND.eind];
  const top = boven(BOCHT.at(-1)!);
  gericht(m, [grond(begin), grond(naad), PLOOI, onder(begin)], NAAR_PLEIN, HOUT);
  gericht(m, [grond(naad), grond(voet), top, PLOOI], NAAR_PLEIN, STAAL);
  gericht(m, [grond(voet), top, boven(NOK)], NAAR_TRAMS, STAAL);
  sokkel(m, VOETSTUK, 1.3, DONKER);
  // Links begint de band boven een donkere, schuine voet.
  const [west, zuid] = [WESTGEVEL[1], WESTGEVEL[2]];
  const apex = onder(VOET);
  gericht(m, [grond(zuid), grond(tussen(zuid, west, 0.05)), apex], [-1, 0, 0], DONKER);
  gericht(m, [grond(zuid), grond([zuid[0] + 3, zuid[1] - 0.99]), apex], [0, 0, 1], DONKER);
}

const ROOSTERS = [[[64, 143.6], [77, 142.6]], [[88, 140.8], [101, 139.8]]] as const satisfies readonly (readonly [Punt2, Punt2])[];

/** Houten plafond onder de luifel en in de hal, met twee roosters en een rij kleine lampen. */
export function bouwPlafond(m: Metselaar, fijn: boolean) {
  gericht(m, [onder(NOK), onder(VOET), PLOOI], [0, -1, 0], HOUT);
  if (!fijn) return;
  const vlak = lager(GROOT, DIK_M + 0.04);
  for (const rooster of ROOSTERS) strook(m, rooster, 1.1, vlak, DONKER, 'onder');
  for (let i = 0; i < 9; i++) {
    const [x, z] = tussen([54, 146.2], [112, 136], i / 8);
    strook(m, [[x - 0.12, z], [x + 0.12, z]], 0.24, vlak, SPOT, 'onder');
  }
}
