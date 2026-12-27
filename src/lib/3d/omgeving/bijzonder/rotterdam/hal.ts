import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2, Verf } from '../markt/vorm/typen';
import { DAK, DONKER, glas, PLAFOND, RAND, STAAL } from './kleuren';
import { DAKRAMEN, doorPunten, GROOT, HOEK, KAP, LAAG, opKap, VOORGEVEL, WESTGEVEL, type Helling } from './maten';
import { dek, lager, plat, schot } from './vlakken';

const xz = ([x, , z]: readonly [number, number, number]): Punt2 => [x, z];
/** Zo dik is de rand van het dak. */
const DIK_M = 0.8;
const { nok, punt, voet, knikWest, wang, teen, knikOost, achterOost, schouder, zoom } = HOEK;
/** Het dak links van de grote zijde loopt langzaam af naar de voet. */
const STROOK = doorPunten(nok, knikWest, voet);

/** Stuk dak met een plafond eronder. */
function schaal(m: Metselaar, hoeken: readonly Punt2[], hoogte: Helling, verf: Verf) {
  dek(m, hoeken, hoogte, verf);
  dek(m, hoeken, lager(hoogte, DIK_M), PLAFOND, 'onder');
}

/** De platte daken om de punt heen, en de twee zijden die van de nok omlaag vouwen. */
export function bouwDaken(m: Metselaar) {
  schaal(m, [xz(nok), xz(punt), xz(voet)], GROOT, STAAL);
  schaal(m, [xz(nok), xz(knikOost), xz(schouder), xz(punt)], LAAG, STAAL);
  schaal(m, [xz(zoom), xz(knikWest), xz(wang), xz(voet), xz(nok)], STROOK, DAK);
  schaal(m, [xz(nok), opKap(KAP.lang, 130), xz(achterOost), xz(knikOost)], plat(KAP.dak), DAK);
  // De wang vouwt van het dak omlaag naar het spoor.
  m.vlak([knikWest, teen, wang], STAAL);
}

/** De steile wand onder de nok, en de rand van het dak rondom. */
export function bouwRanden(m: Metselaar) {
  schot(m, [xz(punt), xz(nok)], LAAG, GROOT, STAAL);
  // Rechts van het glas staat dezelfde wand tot op de grond; daar zie je hem van binnen.
  schot(m, [VOORGEVEL[1], xz(punt)], plat(0), lager(GROOT, DIK_M), STAAL);
  schot(m, [xz(voet), xz(punt)], lager(GROOT, DIK_M), GROOT, RAND);
  schot(m, [xz(wang), xz(voet)], lager(STROOK, DIK_M), STROOK, RAND);
  schot(m, [xz(schouder), xz(knikOost)], plat(0), LAAG, glas(5));
  schot(m, [xz(punt), xz(schouder)], plat(0), LAAG, STAAL);
  schot(m, [xz(knikOost), xz(achterOost)], plat(0), plat(KAP.dak), glas(2));
  schot(m, [xz(achterOost), opKap(KAP.lang, 130)], plat(0), plat(KAP.dak), glas(4));
}

/** Glas onder het dak aan het plein en aan de westkant. */
export function bouwGevels(m: Metselaar) {
  schot(m, VOORGEVEL, plat(3.2), lager(GROOT, DIK_M), glas(0));
  schot(m, VOORGEVEL, plat(0), plat(3.2), DONKER);
  schot(m, [WESTGEVEL[0], WESTGEVEL[1]], plat(0), lager(STROOK, DIK_M), glas(6));
  schot(m, [WESTGEVEL[1], WESTGEVEL[2]], plat(0), lager(STROOK, DIK_M), glas(4));
}

/** Zeven ruiten in de vorm van een vlieger. */
export function bouwDakramen(m: Metselaar) {
  for (const [x, z] of DAKRAMEN) {
    dek(m, [[x - 2.7, z - 8.7], [x + 1.6, z - 1.5], [x + 2.8, z + 5], [x - 3, z + 1]], (a, b) => GROOT(a, b) + 0.06, glas(1));
  }
}
