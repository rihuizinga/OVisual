import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2, Verf } from '../markt/vorm/typen';
import { DAK, GLAS, GOOT, PLAFOND, RAND, STAAL, STIJL } from './kleuren';
import { DAKRAMEN, doorPunten, GOTEN, GROOT, HOEK, KAP, LAAG, opKap, VOORGEVEL, WESTGEVEL, type Helling } from './maten';
import { dek, lager, plat, schot, stijl, strook } from './vlakken';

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
  schot(m, [xz(schouder), xz(knikOost)], plat(0), LAAG, GLAS);
  schot(m, [xz(punt), xz(schouder)], plat(0), LAAG, STAAL);
  schot(m, [xz(knikOost), xz(achterOost)], plat(0), plat(KAP.dak), GLAS);
  schot(m, [xz(achterOost), opKap(KAP.lang, 130)], plat(0), plat(KAP.dak), GLAS);
}

/** Glas onder het dak aan het plein en aan de westkant. De deuren volgen met de hal; daar staat nu nog glas met een rand erboven. */
export function bouwGevels(m: Metselaar, fijn: boolean) {
  const top = (hoogte: Helling) => lager(hoogte, DIK_M);
  const [westhoek, midden, zuid] = WESTGEVEL;
  const gevels = [[VOORGEVEL, GROOT, 9], [[westhoek, midden], STROOK, 4], [[midden, zuid], STROOK, 9]] as const;
  for (const [lijn, hoogte, vakken] of gevels) {
    schot(m, lijn, plat(0), top(hoogte), GLAS);
    if (fijn) for (let i = 0; i <= vakken; i++) stijl(m, lijn, i / vakken, plat(0), top(hoogte), STIJL);
  }
  schot(m, VOORGEVEL.map(([x, z]): Punt2 => [x + 0.14, z + 0.42]) as [Punt2, Punt2], plat(3.4), plat(4), RAND);
}

/** Zeven spitse kappen op de grote zijde: een steile westkant, een schuin dakje en glas op het noordoosten. */
export function bouwDakramen(m: Metselaar) {
  for (const [x, z] of DAKRAMEN) {
    const punt = (dx: number, dz: number, hoog: number): Plek3 => [x + dx, GROOT(x + dx, z + dz) + hoog, z + dz];
    const [noord, west, zuid] = [punt(-2.4, -7.5, 0), punt(-2.4, -0.5, 2), punt(-2.4, 3.2, 0)];
    const [top, oost] = [punt(-0.7, -0.8, 3), punt(1.8, 3.5, 0)];
    m.vlak([noord, zuid, west], STAAL);
    m.vlak([noord, west, top], STAAL);
    m.vlak([west, zuid, top], STAAL);
    m.vlak([zuid, oost, top], STAAL);
    m.vlak([oost, noord, top], GLAS);
  }
}

/** De goten in het dak. */
export function bouwGoten(m: Metselaar) {
  const vlakken = { groot: GROOT, laag: LAAG, strook: STROOK, plat: plat(KAP.dak) };
  for (const naam of ['groot', 'laag', 'strook', 'plat'] as const) {
    for (const lijn of GOTEN[naam]) strook(m, lijn, 0.55, lager(vlakken[naam], -0.06), GOOT);
  }
}
