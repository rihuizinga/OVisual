import { hangOpDek } from './schermplek';
import type { Treinsoort } from './soorten';
import type { Klasse, Omtrek, Raam, Treinplan } from './typen';
import { GANG, vulVak } from './vakken';

/** Vloeren van de twee dekken, afgeleid uit de hoogte van de ramen in de tekening. */
const ONDER = 0.42;
const BOVEN = 2.42;
const DIKTE = 0.12;
const [OP_M, NEER_M] = [2.2, 1.1];
const MIDDEN = 0.05;
const WAND = 1.2;
const UITLOOP = 0.15;
/** Zoveel van een dek blijft bij de trap vrij van stoelen. */
const BIJ_TRAP_M = 0.85;
/** Smal rek boven de ramen, laag genoeg voor een dek van nog geen twee meter. */
const REK = { boven: 1.62, diep: 0.2 };

export interface Bakdeel {
  van: number;
  tot: number;
  /** Hoogte van het balkon waar je vandaan komt. */
  balkon: number;
  ramen: Raam[];
  klasse: (langs: number, dek: 'onder' | 'boven') => Klasse;
}

const midden = ({ onder, boven }: Raam) => (onder + boven) / 2;

/** Heeft dit deel ramen boven de deuren uit? Dan zijn er twee dekken, of één hoog dek boven de techniek. */
export function dekramen(ramen: readonly Raam[], balkon: number) {
  return { hoog: ramen.filter((raam) => midden(raam) > balkon + 1.9), laag: ramen.filter((raam) => midden(raam) < balkon + 0.9) };
}

/** Trappenhuis aan één eind: aan de ene kant omhoog, aan de andere kant omlaag. */
function trappenhuis(uit: Treinplan, omtrek: Omtrek, begin: number, r: 1 | -1, balkon: number, deurtop: number) {
  const bij = (s: number) => begin + r * s;
  const stuk = (a: number, b: number) => ({ van: Math.min(bij(a), bij(b)), tot: Math.max(bij(a), bij(b)) });
  const helling = (laag: number, hoog: number) => (r > 0 ? { begin: laag, eind: hoog } : { begin: hoog, eind: laag });
  const top = omtrek.plafond(bij(1.5));
  uit.trappen.push(
    { begin, richting: r, links: MIDDEN + 0.015, rechts: 1.36, lengte: OP_M, van: balkon, naar: BOVEN },
    { begin, richting: r, links: -1.36, rechts: MIDDEN - 0.015, lengte: NEER_M, van: balkon, naar: ONDER },
  );
  uit.vloeren.push(
    { soort: 'trap', uitloop: UITLOOP, ...stuk(-UITLOOP, OP_M + UITLOOP), links: 0.14, rechts: WAND, ...helling(balkon, BOVEN) },
    { soort: 'trap', uitloop: UITLOOP, ...stuk(-UITLOOP, NEER_M + UITLOOP), links: -WAND, rechts: -0.08, ...helling(balkon, ONDER) },
    { soort: 'gang', ...stuk(OP_M - 0.05, OP_M + 0.8), links: -GANG, rechts: WAND, begin: BOVEN, eind: BOVEN },
    { soort: 'gang', ...stuk(NEER_M - 0.05, OP_M + 0.8), links: -WAND, rechts: -0.08, begin: ONDER, eind: ONDER },
    { soort: 'gang', ...stuk(OP_M + 0.1, OP_M + 0.8), links: -WAND, rechts: GANG, begin: ONDER, eind: ONDER },
  );
  const [a, b] = [stuk(0, OP_M), stuk(NEER_M, OP_M)];
  const dal = (laag: number, hoog: number): [number, number] => (r > 0 ? [laag, hoog] : [hoog, laag]);
  uit.langswanden.push(
    // Onder de trap omhoog zit techniek; daarboven een hekje van glas.
    { ...a, opzij: MIDDEN, onder: [ONDER, ONDER], boven: dal(balkon, BOVEN - 0.02) },
    { ...a, opzij: MIDDEN, onder: dal(balkon, BOVEN), boven: dal(balkon + 1, BOVEN + 1), glas: true },
  );
  uit.dwarswanden.push(
    { langs: bij(0), onder: deurtop, boven: top, links: -1.4, rechts: 1.4 },
    { langs: bij(NEER_M), onder: BOVEN - DIKTE, boven: top, links: -1.4, rechts: MIDDEN, zwevend: true },
    { langs: bij(OP_M + 0.02), onder: ONDER, boven: BOVEN - 0.01, links: MIDDEN, rechts: 1.4 },
  );
  uit.dekken.push(
    { ...stuk(0, NEER_M), links: -1.4, rechts: MIDDEN, vloer: balkon, plafond: deurtop, soort: 'balkon', alleen: 'plafond' },
    { ...a, links: MIDDEN, rechts: 1.4, vloer: BOVEN, plafond: top, soort: 'balkon', alleen: 'plafond' },
    { ...b, links: -1.4, rechts: MIDDEN, vloer: BOVEN, plafond: top, soort: 'balkon' },
    { ...b, links: -1.4, rechts: MIDDEN, vloer: ONDER, plafond: BOVEN - DIKTE, soort: 'balkon' },
  );
}

/** Eén verhoogd dek met onder de vloer de techniek, zoals het motorrijtuig van de DDZ. */
function hoogDek(uit: Treinplan, omtrek: Omtrek, deel: Bakdeel, hoog: Raam[], deurtop: number, soort: Treinsoort) {
  const vloer = midden(hoog[0]!) - 1.12;
  const lang = 1.7;
  const [a, b] = [deel.van + lang, deel.tot - lang];
  for (const [begin, richting] of [[deel.van, 1], [deel.tot, -1]] as const) {
    const [van, tot] = richting > 0 ? [begin, begin + lang] : [begin - lang, begin];
    uit.trappen.push({ begin, richting, links: -0.6, rechts: 0.6, lengte: lang, van: deel.balkon, naar: vloer });
    uit.vloeren.push({
      soort: 'trap', uitloop: UITLOOP, van: van - UITLOOP, tot: tot + UITLOOP, links: -0.5, rechts: 0.5,
      ...(richting > 0 ? { begin: deel.balkon, eind: vloer } : { begin: vloer, eind: deel.balkon }),
    });
    const top = omtrek.plafond((van + tot) / 2);
    for (const opzij of [-0.6, 0.6]) uit.langswanden.push({ van, tot, opzij, onder: [deel.balkon, deel.balkon], boven: [top, top] });
    const gat = { half: 0.6, boven: deurtop - 0.05 };
    uit.dwarswanden.push({ langs: begin, onder: deel.balkon, boven: top, links: -1.4, rechts: 1.4, gat });
    uit.dekken.push({ van, tot, links: -0.6, rechts: 0.6, vloer, plafond: top, soort: 'balkon', alleen: 'plafond' });
    const eind = richting > 0 ? a : b;
    uit.dwarswanden.push({ langs: eind, onder: vloer, boven: top, links: -1.4, rechts: 1.4, gat: { half: 0.6, boven: top - 0.02 } });
  }
  const plafond = Math.min(omtrek.plafond(a), omtrek.plafond(b), vloer + 2.3);
  uit.dekken.push({ van: a, tot: b, links: -1.4, rechts: 1.4, vloer, plafond, soort: 'zit' });
  uit.vloeren.push({ soort: 'gang', van: a, tot: b, links: -GANG, rechts: GANG, begin: vloer, eind: vloer });
  hangOpDek(uit, omtrek, [a + 0.35, b - 0.35], { plafond, rek: { ...REK, boven: vloer + REK.boven } });
  vulVak(uit, omtrek, {
    van: a + 0.35, tot: b - 0.35, vloer, plafond, ramen: hoog, bagage: false, klasse: (langs) => deel.klasse(langs, 'boven'), rek: REK,
  }, soort);
}

/** Alles tussen twee balkons van een dubbeldekker. */
export function bouwDubbeldek(uit: Treinplan, omtrek: Omtrek, deel: Bakdeel, deurtop: number, soort: Treinsoort) {
  const { hoog, laag } = dekramen(deel.ramen, deel.balkon);
  if (laag.length < 2) {
    hoogDek(uit, omtrek, deel, hoog, deurtop, soort);
    return;
  }
  uit.verdiept.push([deel.van + 0.6, deel.tot - 0.6]);
  trappenhuis(uit, omtrek, deel.van, 1, deel.balkon, deurtop);
  trappenhuis(uit, omtrek, deel.tot, -1, deel.balkon, deurtop);
  const [van, tot] = [deel.van + OP_M, deel.tot - OP_M];
  const top = Math.min(omtrek.plafond(van + 1), omtrek.plafond(tot - 1));
  for (const [dek, vloer, plafond, ramen] of [['onder', ONDER, BOVEN - DIKTE, laag], ['boven', BOVEN, top, hoog]] as const) {
    uit.dekken.push({ van, tot, links: -1.4, rechts: 1.4, vloer, plafond, soort: 'zit' });
    uit.vloeren.push({ soort: 'gang', van: van + 0.6, tot: tot - 0.6, links: -GANG, rechts: GANG, begin: vloer, eind: vloer });
    hangOpDek(uit, omtrek, [van + BIJ_TRAP_M, tot - BIJ_TRAP_M], { plafond, rek: { ...REK, boven: vloer + REK.boven } });
    // Bij de trap blijft het vrij; een raam daar geeft alleen licht.
    const zitramen = ramen.filter((raam) => raam.van > van + BIJ_TRAP_M - 0.3 && raam.tot < tot - BIJ_TRAP_M + 0.3);
    vulVak(uit, omtrek, {
      van: van + BIJ_TRAP_M, tot: tot - BIJ_TRAP_M, vloer, plafond, ramen: zitramen, bagage: false, rek: REK,
      klasse: (langs) => deel.klasse(langs, dek),
    }, soort);
  }
}
