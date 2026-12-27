import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2, Verf } from '../markt/vorm/typen';
import { DAK, GLAS, GOOT, HOUT, RAND, STAAL, STIJL } from './kleuren';
import {
  DAKRAMEN, DIK_M, GOTEN, GROOT, HOEK, KAP, LAAG, opKap, STEILE_WAND, STROOK, WEST_OPEN_M, WESTGEVEL, ZIJINGANG, type Helling,
} from './maten';
import { dek, lager, plat, schot, stijl, strook, tussen } from './vlakken';

const afstand = (a: Punt2, b: Punt2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const xz = ([x, , z]: Plek3): Punt2 => [x, z];
const { nok, voet, knikWest, wang, teen, knikOost, achterOost, schouder, zoom } = HOEK;

/** De daken om de punt heen, en de lage zijde die naar de trams vouwt. De punt zelf staat in `punt.ts`. */
export function bouwDaken(m: Metselaar) {
  const schaal = (hoeken: readonly Punt2[], hoogte: Helling, verf: Verf) => {
    dek(m, hoeken, hoogte, verf);
    dek(m, hoeken, lager(hoogte, DIK_M), HOUT, 'onder');
  };
  schaal([xz(nok), xz(knikOost), xz(schouder), STEILE_WAND.eind], LAAG, STAAL);
  schaal([xz(zoom), xz(knikWest), xz(wang), xz(voet), xz(nok)], STROOK, DAK);
  schaal([xz(nok), opKap(KAP.lang, 130), xz(achterOost), xz(knikOost)], plat(KAP.dak), DAK);
  // De wang vouwt van het dak omlaag naar het spoor.
  m.vlak([knikWest, teen, wang], STAAL);
}

/** Dakrand en wanden aan de kant van de trams en aan de westkant. */
export function bouwZijkanten(m: Metselaar, fijn: boolean) {
  schot(m, [xz(wang), xz(voet)], lager(STROOK, DIK_M), STROOK, RAND);
  schot(m, [xz(schouder), xz(knikOost)], plat(0), LAAG, GLAS);
  schot(m, [STEILE_WAND.eind, xz(schouder)], plat(0), LAAG, STAAL);
  schot(m, [xz(knikOost), xz(achterOost)], plat(0), plat(KAP.dak), GLAS);
  // Verder naar het noorden is de kap open: daar lopen perrons en sporen naar buiten.
  bouwWestgevel(m, fijn);
}

/** De glazen westgevel, met een open doorgang op de plek waar het pad naar de perrons loopt. */
function bouwWestgevel(m: Metselaar, fijn: boolean) {
  const [westhoek, midden, zuid] = WESTGEVEL;
  const onderDak = lager(STROOK, DIK_M);
  const begin = tussen(westhoek, midden, WEST_OPEN_M / afstand(westhoek, midden));
  const { langs, half, hoog } = ZIJINGANG;
  const op = (meter: number) => tussen(midden, zuid, meter / afstand(midden, zuid));
  const [links, rechts] = [op(langs - half), op(langs + half)];
  schot(m, [begin, midden], plat(0), onderDak, GLAS);
  schot(m, [midden, links], plat(0), onderDak, GLAS);
  schot(m, [links, rechts], plat(hoog), onderDak, GLAS);
  schot(m, [rechts, zuid], plat(0), onderDak, GLAS);
  if (!fijn) return;
  for (const [lijn, vakken] of [[[begin, midden], 3], [[midden, zuid], 9]] as const) {
    for (let i = 0; i <= vakken; i++) stijl(m, lijn, i / vakken, plat(0), onderDak, STIJL);
  }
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
