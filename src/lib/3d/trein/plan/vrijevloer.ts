import { bakBij } from './bakken';
import type { Dek, Omtrek, Treinplan, Vloervlak } from './typen';
import { GANG, STOEL_BREED, STOEL_DIEP } from './vakken';

/** Zo fijn meten we langs de trein, en zo lang moet een vrij stuk zijn om erin te stappen. */
const [KORREL_M, KORTST_M] = [0.05, 0.7];
/** Een korter stukje dat overblijft tussen twee vakken laten we weg. */
const SNIPPER_M = 0.3;
/** Verder dan dit loopt de vloer niet door; en zo ver steekt een vrij vak over het gangpad heen. */
const [RAND_M, OVERLAP_M] = [1.2, 0.1];
/** Smaller dan dit is het de moeite niet: dan loop je al vlak langs wat er staat. */
const MINSTENS_M = 0.1;
/** Ruimte tot een wand die in de lengte staat, zoals het hekje bij de trap. */
const HEK_M = 0.13;
/** Zo ver blijft een vak van een toilet: komen de vloeren dichter bij elkaar, dan loop je er door de wand heen naar binnen. */
const NAAST_WC_M = 0.1;
/** Hier telt iets als in de weg: tussen je enkels en je kruin. */
const [ENKEL_M, KRUIN_M] = [0.1, 1.8];

/** Iets dat op de vloer staat: langs de trein van en tot, en opzij van links tot rechts. */
interface Ding {
  van: number;
  tot: number;
  links: number;
  rechts: number;
}

const rond = (langs: number, opzij: number, lang: number, breed: number): Ding =>
  ({ van: langs - lang / 2, tot: langs + lang / 2, links: opzij - breed / 2, rechts: opzij + breed / 2 });

/** Alles wat op dit dek in de weg staat. */
function dingenOp(plan: Treinplan, { vloer }: Dek): Ding[] {
  const inDeWeg = (onder: number, boven: number) => boven > vloer + ENKEL_M && onder < vloer + KRUIN_M;
  const stoelen = [...plan.stoelen, ...plan.klapstoelen].filter(({ hoogte }) => inDeWeg(hoogte, hoogte + 1));
  const blokken = [...plan.tafels, ...plan.tafels.map((tafel) => bakBij(tafel, plan)), ...plan.prullenbakken]
    .filter(({ hoogte, maat }) => inDeWeg(hoogte - maat[2] / 2, hoogte + maat[2] / 2));
  return [
    ...stoelen.map(({ langs, opzij, kijk }) => rond(langs, opzij, kijk[0] ? 2 * STOEL_DIEP : STOEL_BREED, STOEL_BREED)),
    ...blokken.map(({ langs, opzij, maat }) => rond(langs, opzij, maat[0], maat[1])),
    ...plan.dwarswanden.filter(({ onder, boven }) => inDeWeg(onder, boven)).flatMap(({ langs, links, rechts, gat }) =>
      (gat ? [[links, -gat.half], [gat.half, rechts]] as const : [[links, rechts]] as const)
        .map(([a, b]) => ({ van: langs - KORREL_M, tot: langs + KORREL_M, links: a, rechts: b }))),
    // Om een ruim toilet loopt de gang al langs de andere wand.
    ...plan.toiletten.filter((wc) => inDeWeg(wc.vloer, wc.boven))
      .map(({ van, tot, wand, ruim }) => ({ van: van - NAAST_WC_M, tot: tot + NAAST_WC_M, links: ruim ? -RAND_M : wand, rechts: RAND_M })),
  ];
}

/** Een smal hoekje tussen twee stoelen telt niet mee: elke plek krijgt de breedte van een vak waar je echt in past. */
function alleenRuim(breedtes: readonly number[]): number[] {
  const venster = Math.round(KORTST_M / KORREL_M);
  const smalst = breedtes.map((_, i) => (i + venster > breedtes.length ? 0 : Math.min(...breedtes.slice(i, i + venster))));
  return breedtes.map((_, i) => Math.max(...smalst.slice(Math.max(0, i - venster + 1), i + 1)));
}

/** De vrije vloer naast het gangpad, aan één kant van één dek. */
function naastGang(omtrek: Omtrek, dek: Dek, dingen: readonly Ding[], kant: 1 | -1): Vloervlak[] {
  const { van, tot, vloer } = dek;
  const [binnen, buiten] = kant > 0 ? [dek.links, dek.rechts] : [-dek.rechts, -dek.links];
  // Boven een trap begint het dek pas naast het hekje.
  const begin = Math.max(GANG - OVERLAP_M, binnen + HEK_M);
  const aantal = Math.floor((tot - van) / KORREL_M);
  const breedtes = Array.from({ length: aantal }, (_, i) => {
    const langs = van + (i + 0.5) * KORREL_M;
    // Het hele stukje moet vrij zijn, dus ook wat er maar half in staat telt mee.
    const naast = dingen.filter((ding) => ding.van < langs + KORREL_M / 2 && ding.tot > langs - KORREL_M / 2)
      .map(({ links, rechts }) => (kant > 0 ? [links, rechts] : [-rechts, -links]) as [number, number])
      .filter(([, ver]) => ver > begin).map(([dichtbij]) => dichtbij);
    const wand = Math.min(omtrek.breedte(langs, vloer + 0.3), omtrek.breedte(langs, vloer + 1.6)) - 0.05;
    return Math.min(RAND_M, buiten, wand, ...naast);
  });
  const ruim = alleenRuim(breedtes);
  const uit: Vloervlak[] = [];
  let eind = 0;
  for (let i = 0; i < aantal; i = eind) {
    const breed = ruim[i]!;
    while (eind < aantal && Math.abs(ruim[eind]! - breed) < 0.02) eind++;
    if (breed < Math.max(GANG, begin) + MINSTENS_M || (eind - i) * KORREL_M < SNIPPER_M) continue;
    const [links, rechts] = kant > 0 ? [begin, breed] : [-breed, -begin];
    // Loopt het vak door tot het eind van dit dek, dan sluit het aan op wat daarna komt.
    const [voor, achter] = [i === 0 ? van - KORREL_M : van + i * KORREL_M, eind === aantal ? tot + KORREL_M : van + eind * KORREL_M];
    uit.push({ soort: 'gang', van: voor, tot: achter, links, rechts, begin: vloer, eind: vloer });
  }
  return uit;
}

const ligtIn = (klein: Vloervlak, groot: Vloervlak) => klein.van >= groot.van && klein.tot <= groot.tot && klein.links >= groot.links
  && klein.rechts <= groot.rechts && groot.begin === klein.begin && groot.eind === klein.begin;

/**
 * Maakt alle vloer beloopbaar die je vrij ziet liggen, ook naast het gangpad: bij een trap, een leeg vak of tegenover een enkele stoel.
 * Zonder dit sta je daar tegen een muur die je niet ziet.
 */
export function legVrijeVloer(uit: Treinplan, omtrek: Omtrek) {
  for (const dek of uit.dekken) {
    if (dek.soort === 'doorgang' || dek.alleen === 'plafond') continue;
    const dingen = dingenOp(uit, dek);
    const nieuw = ([-1, 1] as const).flatMap((kant) => naastGang(omtrek, dek, dingen, kant));
    uit.vloeren.push(...nieuw.filter((vak) => !uit.vloeren.some((vloer) => ligtIn(vak, vloer))));
  }
}
