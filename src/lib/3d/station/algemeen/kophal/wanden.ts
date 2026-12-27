import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos, type Drie, type Verf } from '../../basis/vormen';
import { DONKERSTAAL } from '../../onderdelen/verven';
import type { Kopgebouw } from './gebouw';

type Span = readonly [van: number, tot: number];

/** Rechte glazen wand. `op` geeft een punt op de wand, `m` meter vanaf de nul van het stelsel. */
export interface Glaswand {
  graden: number;
  lang: Span;
  op: (m: number) => Punt;
  deuren: readonly Span[];
  /** Hieronder is de wand open, zoals boven de sporen. */
  onder: number;
}

const STIJL_M = 4;
const REGEL_M = 4.2;
/** Half zo dik als de wand voor wie ertegenaan loopt. */
const DIK_M = 0.12;
export const DEUR_M = 4.2;
/** Zoveel donkerder dan het dak zijn de stijlen. Tegen een lichte lucht zie je ze anders niet staan. */
const STIJLTOON = 0.62;

/** De kleur van een stijl: het staal van het station, een tint donkerder. */
export const donkerder = (kleur: string, toon = STIJLTOON) => `#${[1, 3, 5].map((i) =>
  Math.round(Number.parseInt(kleur.slice(i, i + 2), 16) * toon).toString(16).padStart(2, '0')).join('')}`;

/** De wanden van het gebouw, met de deuren die erin horen. */
export function maakGlaswanden(
  { v, u, spoorpoort, voorhuis }: Kopgebouw, deuren: (graden: number) => readonly Span[], open: Span,
): Glaswand[] {
  return [
    // Aan de stadskant is de wand onderin open: daar loop je onder het kantoor door.
    ...([[v[0], voorhuis.v[0], 0], [...voorhuis.v, voorhuis.hoog], [voorhuis.v[1], v[1], 0]] as const).map(([van, tot, onder]): Glaswand =>
      ({ graden: 0, lang: [van, tot], op: (m) => [m, u[0]], deuren: [], onder })),
    // Alleen waar treinen en perrons naar binnen komen is de wand onderin open; ernaast staat het glas op de vloer.
    ...([[v[0], open[0], 0], [...open, spoorpoort], [open[1], v[1], 0]] as const).filter(([van, tot]) => tot > van).map(
      ([van, tot, onder]): Glaswand => ({ graden: 180, lang: [van, tot], op: (m) => [m, u[1]], deuren: [], onder })),
    { graden: 270, lang: u, op: (m) => [v[0], m], deuren: deuren(270), onder: 0 },
    { graden: 90, lang: u, op: (m) => [v[1], m], deuren: deuren(90), onder: 0 },
  ];
}

/** Glas van de vloer tot het dak met slanke stijlen; boven een deur begint het glas hoger. */
export function* zetGlaswand(plaats: Bouwplaats, { op, lang: [van, tot], deuren, onder }: Glaswand, hoog: number, staal: string) {
  const stijl: Verf = { kleur: donkerder(staal), ruw: 0.45 };
  const dwars = op(van)[0] === op(tot)[0];
  const maat = (langs: number, hoogte: number, dik: number): Drie => (dwars ? [dik, hoogte, langs] : [langs, hoogte, dik]);
  const zet = (m: number, langs: number, y: number, hoogte: number, dik: number, verf: Verf) => {
    const [pv, pu] = op(m);
    plaats.lak(doos(maat(langs, hoogte, dik), [pv, y, pu], verf));
  };
  const randen = [van, ...deuren.flat(), tot];
  for (let i = 1; i < randen.length; i++) {
    const [a, b] = [randen[i - 1]!, randen[i]!];
    const isDeur = i % 2 === 0;
    const voet = isDeur ? DEUR_M : onder;
    plaats.vlak('glas').wand([op(a), op(b)], voet, hoog, { onder: 1 });
    const [[av, au], [bv, bu]] = [op(a), op(b)];
    const vak = dwars ? rechthoek(av - DIK_M, au, av + DIK_M, bu) : rechthoek(av, au - DIK_M, bv, au + DIK_M);
    if (!isDeur && onder === 0) plaats.hindernis(vak, 0, hoog);
    const delen = Math.max(1, Math.round((b - a) / STIJL_M));
    const laatste = i === randen.length - 1 ? 1 : 0;
    for (let k = 0; k < delen + laatste; k++) zet(a + ((b - a) * k) / delen, 0.1, voet, hoog - voet, 0.34, stijl);
    if (!isDeur) continue;
    // Een donkere omlijsting, zodat je van ver ziet waar je naar binnen loopt.
    for (const kant of [a, b]) zet(kant, 0.22, 0, DEUR_M, 0.6, DONKERSTAAL);
    zet((a + b) / 2, b - a + 0.22, DEUR_M, 0.34, 0.6, DONKERSTAAL);
  }
  yield;
  const midden = (van + tot) / 2;
  for (let y = DEUR_M + 0.34 + REGEL_M; y < hoog - 1; y += REGEL_M) if (y > onder) zet(midden, tot - van, y, 0.1, 0.16, stijl);
  if (onder > 0) zet(midden, tot - van, onder - 0.3, 0.6, 0.5, stijl);
}
