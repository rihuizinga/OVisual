import type { Metselaar } from '../markt/vorm/metselaar';
import { schrijf } from '../markt/vorm/letters';
import { kroonlijst, profiel } from '../markt/vorm/profiel';
import type { Plek3, Punt2 } from '../markt/vorm/typen';
import { blok, opMuur, opPlek, rechthoek, wand } from '../markt/vorm/vormen';
import { mansarde, schuin } from './dak';
import { DEURHOUT, GRANIET, HALLICHT, IJZER, LEI, PLATDAK, STEEN, ZANDSTEEN } from './kleuren';
import { DEUR, DEUREN, LAGEN, MIDDEN, TOP, TOREN } from './maten';
import { gatVan, omlijst, type Venster } from './raam';
import { halfzuil, speklagen } from './versiering';

const HALF = TOREN.van;
/** Pijlers tussen de deuren, en daarboven de zuilen. */
const PIJLERS = [-5.14, -1.83, 1.83, 5.14] as const;
const FRIES = 10.2;
const RAMEN: readonly Venster[] = DEUREN.flatMap(({ x }): Venster[] => [
  { x, y: LAGEN.een + 0.95, breed: 2.4, hoog: 3.6, rond: true },
  { x: x - 0.68, y: LAGEN.twee + 1.05, breed: 0.95, hoog: 2.5 }, { x: x + 0.68, y: LAGEN.twee + 1.05, breed: 0.95, hoog: 2.5 },
]);

/** Muur tussen de torens. Onder zitten drie open doorgangen naar de hal; de hal zelf hoort bij het station. */
export function bouwMiddenmuur(m: Metselaar, fijn: boolean) {
  const doorgangen = DEUREN.flatMap(({ x, breed }): Punt2[] =>
    [[x - breed / 2, 0], [x - breed / 2, DEUR.hoog], [x + breed / 2, DEUR.hoog], [x + breed / 2, 0]]);
  wand(m, [[-HALF, 0], ...doorgangen, [HALF, 0], [HALF, MIDDEN.goot], [-HALF, MIDDEN.goot]], RAMEN.map(gatVan), STEEN);
  for (const raam of RAMEN) omlijst(m, raam, fijn);
  for (const deur of DEUREN) doorgang(m, deur, fijn);
  if (fijn) speklagen(m, -HALF, HALF, [6.1, 6.9, 7.7, 8.5, 9.3, 12, 12.8, 13.6], RAMEN);
}

const staand = (breed: number, hoog: number): Plek3[] => rechthoek(0, 0, breed, hoog).map(([x, y]): Plek3 => [x, y, 0]);

/** Zijkanten van de doorgang, een bovenlicht en smalle houten stijlen. Van ver zie je er het licht van de hal. */
function doorgang(m: Metselaar, { x, breed }: (typeof DEUREN)[number], fijn: boolean) {
  const [half, { open, hoog, diep }] = [breed / 2, DEUR];
  for (const kant of [-1, 1]) {
    const rand = x + kant * half;
    m.in(opPlek(rand, 0, -diep / 2, -kant * 90), () => m.vlak(staand(diep, hoog), GRANIET));
    blok(m, [rand - (kant > 0 ? 0.12 : 0), 0, -diep], [rand + (kant > 0 ? 0 : 0.12), hoog, -diep + 0.15], DEURHOUT);
  }
  m.vlak([[x - half, hoog, -diep], [x + half, hoog, -diep], [x + half, hoog, 0], [x - half, hoog, 0]], ZANDSTEEN);
  blok(m, [x - half, open, -diep], [x + half, open + 0.16, -diep + 0.2], DEURHOUT);
  m.in(opPlek(x, open + 0.16, -diep + 0.08), () => m.vlak(staand(breed, hoog - open - 0.16), HALLICHT));
  const vanVer = () => m.in(opPlek(x, 0, -diep + 0.02), () => m.vlak(staand(breed, open), HALLICHT));
  if (fijn) m.laag('ver', vanVer);
  else vanVer();
}

/** Granieten pijlers, twee zuilenrijen, lijsten en het opschrift. */
export function bouwOrde(m: Metselaar, fijn: boolean) {
  // Het graniet loopt van doorgang tot doorgang.
  const randen = [-HALF, ...DEUREN.flatMap(({ x, breed }) => [x - breed / 2, x + breed / 2]), HALF];
  for (let i = 0; i < randen.length; i += 2) opMuur(m, [randen[i]!, 0, 0], [randen[i + 1]!, LAGEN.een, 0.06], GRANIET);
  for (const x of PIJLERS) {
    blok(m, [x - 0.31, 0, 0], [x + 0.31, LAGEN.een, 0.34], GRANIET);
    if (fijn) opMuur(m, [x - 0.31, 0, 0], [x + 0.31, 0.7, 0.42], GRANIET);
    halfzuil(m, x, LAGEN.een + 0.5, FRIES, true, fijn);
    halfzuil(m, x, LAGEN.twee + 0.55, MIDDEN.goot - 0.6, false, fijn);
  }
  opMuur(m, [-HALF, FRIES, 0], [HALF, LAGEN.twee, 0.36], ZANDSTEEN);
  schrijf(m, 'HOLLANDSCHE IJZEREN SPOORWEGMAATSCHAPPIJ', { y: FRIES + 0.18, z: 0.39, hoog: 0.32, dik: 0.16 }, IJZER);
  for (const [y, uit] of [[LAGEN.een, 0.5], [LAGEN.twee, 0.62], [MIDDEN.goot - 0.6, 0.6]] as const) {
    profiel(m, kroonlijst(y, 0.6, uit), -HALF, HALF, ZANDSTEEN);
  }
}

/** Zijmuren boven de vleugels, de achterkant en de daken. */
export function bouwMiddenrest(m: Metselaar) {
  const { half, achter, goot, knik, top } = MIDDEN;
  mansarde(m, [-half, half, achter, 0, goot], { knik, top }, LEI, PLATDAK);
  const { half: breed, boven, hoog, voor, achter: diep } = TOP;
  schuin(m, [[-breed, breed, diep, voor, goot], [-boven, boven, diep + 1.5, voor, hoog]], LEI, PLATDAK);
  const [begin, lang] = [TOREN.voor - TOREN.diep, -achter - TOREN.diep + TOREN.voor];
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * half, 0, begin - lang / 2, kant * 90), () => wand(m, rechthoek(0, 0, lang, goot), [], STEEN));
  }
  const ramen = DEUREN.map(({ x }): Venster => ({ x, y: 5.4, breed: 2.6, hoog: 4.4, rond: true }));
  m.in(opPlek(0, 0, achter, 180), () => {
    wand(m, rechthoek(0, 0, half * 2, goot), ramen.map(gatVan), STEEN);
    for (const raam of ramen) omlijst(m, raam, false);
    profiel(m, kroonlijst(goot - 0.6, 0.6, 0.45), -half, half, ZANDSTEEN);
  });
}
