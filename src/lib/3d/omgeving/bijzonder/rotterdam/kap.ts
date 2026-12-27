import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2 } from '../markt/vorm/typen';
import { DAK, GLAS, KAPDAK, KAPGLAS, PANEEL, RAND, STIJL } from './kleuren';
import { GOLF, HOEK, KAP, opKap, PANEELVLEKKEN, ZUIDWAND_LANG } from './maten';
import { dek, plat, schot, stijl } from './vlakken';

const RAND_M = 0.9;
const xz = ([x, , z]: Plek3): Punt2 => [x, z];
const [ZUIDWEST, WEST, OOST] = [opKap(0, KAP.diep), opKap(0, 0), opKap(KAP.lang, 0)];
const AANTAL = Math.round((GOLF.tot - GOLF.van) / GOLF.breed);
/** Begin, midden en eind van elke golf, in meters langs het spoor. */
const GOLVEN = Array.from({ length: AANTAL }, (_, i) => {
  const stap = (GOLF.tot - GOLF.van) / AANTAL;
  return [GOLF.van + i * stap, GOLF.van + (i + 0.5) * stap, GOLF.van + (i + 1) * stap] as const;
});

/** Zuidelijk van de golven loopt het dak van de kap iets af. */
function zuiddak(x: number, z: number): number {
  const dwars = (x - WEST[0]) * KAP.dwars[0] + (z - WEST[1]) * KAP.dwars[1];
  return KAP.dak - 0.066 * Math.max(0, dwars - GOLF.achter - 7.5);
}

/** Deelt een golf in stukken met en zonder zonnepanelen. De rand van een vlek verspringt per twee golven, dus in trapjes. */
export function banen(golf: number): (readonly [van: number, tot: number, paneel: boolean])[] {
  const langs = GOLF.van + (Math.floor(golf / 2) * 2 + 1) * GOLF.breed;
  const stap = (GOLF.achter - GOLF.voor) / 24;
  const uit: [number, number, boolean][] = [];
  for (let i = 0; i < 24; i++) {
    const van = GOLF.voor + i * stap;
    const paneel = PANEELVLEKKEN.some(([l, d, half, diep]) => ((langs - l) / half) ** 2 + ((van + stap / 2 - d) / diep) ** 2 < 1);
    const vorige = uit.at(-1);
    if (vorige?.[2] === paneel) vorige[1] = van + stap;
    else uit.push([van, van + stap, paneel]);
  }
  return uit;
}

/** De golven van het glazen dak. De onderkant, boven de perrons, hoort bij het station. */
export function bouwGolven(m: Metselaar) {
  const { voor, achter, dal, top } = GOLF;
  const hoek = (langs: number, dwars: number, y: number): Plek3 => {
    const [x, z] = opKap(langs, dwars);
    return [x, y, z];
  };
  GOLVEN.forEach(([begin, midden, eind], i) => {
    for (const [van, tot, paneel] of banen(i)) {
      const [west, oost] = paneel ? PANEEL : KAPDAK;
      m.vlak([hoek(begin, tot, dal), hoek(midden, tot, top), hoek(midden, van, top), hoek(begin, van, dal)], west);
      m.vlak([hoek(midden, tot, top), hoek(eind, tot, dal), hoek(eind, van, dal), hoek(midden, van, top)], oost);
    }
    m.vlak([hoek(begin, voor, dal), hoek(midden, voor, top), hoek(eind, voor, dal)], STIJL);
    m.vlak([hoek(begin, achter, dal), hoek(eind, achter, dal), hoek(midden, achter, top)], STIJL);
  });
}

/** De vlakke rand om de golven heen. */
export function bouwKaprand(m: Metselaar) {
  const { lang, dak } = KAP;
  const { van, tot, voor, achter } = GOLF;
  dek(m, [opKap(0, 0), opKap(van, 0), opKap(van, achter), opKap(0, achter)], plat(dak), DAK);
  dek(m, [opKap(tot, 0), opKap(lang, 0), opKap(lang, achter), opKap(tot, achter)], plat(dak), DAK);
  dek(m, [opKap(van, 0), opKap(tot, 0), opKap(tot, voor), opKap(van, voor)], plat(dak), DAK);
  dek(m, [opKap(van, 0), opKap(tot, 0), opKap(tot, voor), opKap(van, voor)], plat(dak - RAND_M), RAND, 'onder');
  dek(m, [opKap(0, achter), opKap(lang, achter), opKap(lang, achter + 7.5), opKap(0, achter + 7.5)], plat(dak), DAK);
  dek(m, [opKap(0, achter + 7.5), opKap(112, achter + 7.5), xz(HOEK.knikWest), ZUIDWEST], zuiddak, DAK);
  const onderRand = (x: number, z: number) => zuiddak(x, z) - RAND_M;
  schot(m, [ZUIDWEST, xz(HOEK.knikWest)], onderRand, zuiddak, RAND);
  schot(m, [OOST, WEST], plat(dak - RAND_M), plat(dak + 0.2), RAND);
  schot(m, [WEST, ZUIDWEST], onderRand, zuiddak, RAND);
  schot(m, [opKap(lang, KAP.diep), OOST], plat(dak - RAND_M), plat(dak), RAND);
}

/** Glas aan de noord- en zuidkant. Aan de koppen rijden de treinen eronderdoor, dus daar is het open. */
export function bouwKapwanden(m: Metselaar, fijn: boolean) {
  const zuidhoek = opKap(ZUIDWAND_LANG, KAP.diep);
  const boven = (x: number, z: number) => zuiddak(x, z) - RAND_M;
  schot(m, [ZUIDWEST, zuidhoek], plat(0), boven, GLAS);
  if (fijn) for (let i = 0; i <= 18; i++) stijl(m, [ZUIDWEST, zuidhoek], i / 18, plat(0), boven, STIJL);
  // De noordgevel zet de golven van het dak rechtop voort.
  const top = plat(KAP.dak - RAND_M);
  schot(m, [opKap(GOLF.van, 0), WEST], plat(0), top, GLAS);
  schot(m, [OOST, opKap(GOLF.tot, 0)], plat(0), top, GLAS);
  for (const [begin, midden, eind] of GOLVEN) {
    schot(m, [opKap(midden, 0), opKap(begin, 0.9)], plat(0), top, KAPGLAS[0]);
    schot(m, [opKap(eind, 0.9), opKap(midden, 0)], plat(0), top, KAPGLAS[1]);
  }
}
