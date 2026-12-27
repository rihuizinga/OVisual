import { BAKSTEEN, DONKERE_LEI, KERKGLAS, KERKSTEEN as LICHTE_STEEN } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Gat, Plek3, Punt2, Verf } from '../vorm/typen';
import { blok, boog, opPlek, plaat, plaatje, rechthoek, wand } from '../vorm/vormen';
import { DWARS, SCHIP, ZIJBEUK, type ZIJBEUKEN } from './maten';
import { maaswerk, type Raammaat } from './venster';

/** Afstand tussen de steunberen, gemeten in de BAG. */
const TRAVEE = 5.08;

/** Zo diep ligt het glas in de muur. */
export const GLASDIEP = 0.5;

/** Spitsboograam met een lichte omlijsting. */
export const kerkraam = ({ x = 0, y, breed, hoog }: Raammaat, stappen = 5): Gat =>
  ({ omtrek: boog(x, y, breed, hoog, true, stappen), diep: GLASDIEP, vulling: KERKGLAS, dag: LICHTE_STEEN });

interface Muur {
  x: number;
  /** 1 kijkt naar rechts, -1 naar links. */
  kant: number;
  van: number;
  tot: number;
  hoogte: readonly [onder: number, boven: number];
  raam: Raammaat;
  steunbeer: number;
  steen?: Verf;
}

/** Lange muur met een spitsboograam en een steunbeer per travee. */
export function langeMuur(
  m: Metselaar, { x, kant, van, tot, hoogte: [onder, boven], raam, steunbeer, steen = BAKSTEEN }: Muur, fijn: boolean,
) {
  const lang = van - tot;
  const aantal = Math.max(1, Math.round(lang / TRAVEE));
  const stap = lang / aantal;
  m.in(opPlek(x, 0, (van + tot) / 2, kant * 90), () => {
    const midden = Array.from({ length: aantal }, (_, i) => -lang / 2 + (i + 0.5) * stap);
    const ramen = midden.map((plek) => kerkraam({ ...raam, x: plek }, fijn ? 5 : 2));
    wand(m, rechthoek(0, onder, lang, boven - onder), ramen, steen);
    blok(m, [-lang / 2, boven - 0.4, 0], [lang / 2, boven, 0.3], LICHTE_STEEN);
    // Hoog achter de zijbeuken zie je alleen de spijl in het midden.
    if (fijn) for (const plek of midden) {
      if (steunbeer) maaswerk(m, { ...raam, x: plek }, GLASDIEP, 2);
      else plaatje(m, plek, 0.08, raam.y, raam.y + raam.hoog, 0.12 - GLASDIEP, LICHTE_STEEN);
    }
    if (!steunbeer) return;
    for (let i = 0; i <= aantal; i++) {
      const plek = -lang / 2 + i * stap;
      blok(m, [plek - 0.5, onder, 0], [plek + 0.5, boven - 1.6, steunbeer], steen, LICHTE_STEEN);
      const band = onder + (boven - onder) * 0.45;
      if (fijn) blok(m, [plek - 0.56, band, 0], [plek + 0.56, band + 0.3, steunbeer + 0.06], LICHTE_STEEN);
    }
  });
}

/** Zadeldak langs de kerk, van `van` naar `tot`. */
export function zadeldak(m: Metselaar, [links, nok, rechts]: readonly [Punt2, Punt2, Punt2], van: number, tot: number) {
  const dak = ([ax, ay]: Punt2, [bx, by]: Punt2): Plek3[] =>
    [[ax, ay, van], [bx, by, van], [bx, by, tot], [ax, ay, tot]];
  m.vlak(dak(links, nok), DONKERE_LEI);
  m.vlak(dak(nok, rechts), DONKERE_LEI);
}

/** Topgevel met een groot spitsboograam, lichte randen en een kruisbloem. */
export function topgevel(
  m: Metselaar, breed: number, goot: number, nok: { x: number; y: number }, raam: Raammaat, fijn: boolean, steen = BAKSTEEN,
) {
  const half = breed / 2;
  const omtrek: Punt2[] = [[-half, 0], [half, 0], [half, goot], [nok.x, nok.y + 0.7], [-half, goot]];
  wand(m, omtrek, [kerkraam({ ...raam, x: nok.x })], steen);
  if (fijn) maaswerk(m, { ...raam, x: nok.x }, GLASDIEP, 3, true);
  for (const [ax, ay] of [[half, goot], [-half, goot]] as const) {
    const [bx, by] = [nok.x, nok.y + 0.7];
    const strook: Punt2[] = [[ax, ay], [ax, ay + 0.5], [bx, by + 0.55], [bx, by]];
    plaat(m, ax > 0 ? strook : [...strook].reverse(), -0.6, 0.18, LICHTE_STEEN, true);
    // Achterkant van de muur, voor zover die boven het dak uitsteekt.
    const rug: Punt2[] = [[ax, ay - 1], [bx, by - 1], [bx, by], [ax, ay]];
    m.vlak((ax > 0 ? rug : [...rug].reverse()).map(([x, y]): Plek3 => [x, y, -0.02]), steen);
  }
  blok(m, [nok.x - 0.18, nok.y + 0.9, -0.3], [nok.x + 0.18, nok.y + 2.4, 0.06], LICHTE_STEEN);
  for (const y of [goot * 0.3, goot * 0.62, goot]) {
    for (const kant of [-1, 1]) {
      const [a, b] = [nok.x + kant * (raam.breed / 2 + 0.35), kant * half];
      if ((b - a) * kant > 0.2) blok(m, [Math.min(a, b), y, 0], [Math.max(a, b), y + 0.3, 0.05], LICHTE_STEEN);
    }
  }
}

/** Zijbeuk met een eigen dak en puntgevel aan het plein. */
export function bouwZijbeuk(m: Metselaar, { binnen, buiten, nok: nokX, voor }: (typeof ZIJBEUKEN)[number], fijn: boolean) {
  const { goot, nok, tot } = ZIJBEUK;
  const kant = Math.sign(buiten);
  const [links, rechts] = [Math.min(binnen, buiten), Math.max(binnen, buiten)];
  const midden = (links + rechts) / 2;
  m.in(opPlek(midden, 0, voor), () => {
    topgevel(m, rechts - links, goot, { x: nokX - midden, y: nok }, { breed: 3.6, y: 3.4, hoog: 9.4 }, fijn);
  });
  zadeldak(m, [[links, goot], [nokX, nok], [rechts, goot]], voor, tot);
  const raam = { y: 3.2, breed: 2.5, hoog: 7.2 };
  langeMuur(m, { x: buiten, kant, van: voor, tot, hoogte: [0, goot], raam, steunbeer: 0.9 }, fijn);
}

/** Hoog middenschip met ramen boven de zijbeuken. */
export function bouwSchip(m: Metselaar, fijn: boolean) {
  const { half, goot, nok, tot } = SCHIP;
  zadeldak(m, [[-half, goot], [0, nok], [half, goot]], -6, tot);
  for (const kant of [-1, 1]) {
    const raam = { y: 13.6, breed: 1.9, hoog: 4.4 };
    langeMuur(m, { x: kant * half, kant, van: -6.3, tot: ZIJBEUK.tot, hoogte: [11.5, goot], raam, steunbeer: 0 }, fijn);
  }
}

/** Dwarsschip: rechts een topgevel, links een schild. */
export function bouwDwarsschip(m: Metselaar, fijn: boolean) {
  const { z, half, links, rechts, goot, nok, schild } = DWARS;
  const [voor, achter] = [z + half, z - half];
  m.vlak([[links, goot, voor], [rechts, goot, voor], [rechts, nok, z], [schild, nok, z]], DONKERE_LEI);
  m.vlak([[rechts, goot, achter], [links, goot, achter], [schild, nok, z], [rechts, nok, z]], DONKERE_LEI);
  m.vlak([[links, goot, achter], [links, goot, voor], [schild, nok, z]], DONKERE_LEI);
  const raam = { breed: 5, y: 4, hoog: 13 };
  m.in(opPlek(rechts, 0, z, 90), () => topgevel(m, half * 2, goot, { x: 0, y: nok }, raam, fijn));
  m.in(opPlek(links, 0, z, -90), () => {
    wand(m, rechthoek(0, 0, half * 2, goot), [kerkraam(raam)], BAKSTEEN);
    if (fijn) maaswerk(m, raam, GLASDIEP, 3, true);
    blok(m, [-half, goot - 0.4, 0], [half, goot, 0.3], LICHTE_STEEN);
  });
  for (const [vlak, graden] of [[voor, 0], [achter, 180]] as const) {
    m.in(opPlek((links + rechts) / 2, 0, vlak, graden), () => wand(m, rechthoek(0, 0, rechts - links, goot), [], BAKSTEEN));
  }
  for (const [x, richting] of [[rechts, 1], [links, -1]] as const) for (const dz of [voor - 0.6, achter + 0.6]) {
    const uit = x + richting * 1.5;
    blok(m, [Math.min(x, uit), 0, dz - 0.6], [Math.max(x, uit), goot - 2, dz + 0.6], BAKSTEEN, LICHTE_STEEN);
  }
}
