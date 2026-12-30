import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { glad, Oppervlak } from '../../basis/oppervlak';
import { verf } from '../../basis/vormen';
import { SCHUIN } from '../ingang/deuren';
import { cirkel } from '../plafond/vorm';
import { boog } from './bocht';
import { GLAS_V, GLASGANG, NOORDHAL, NOORDHAL_Y, NOORDZUILEN } from './plan';
import { EILANDWAND, plafondhoogte, plafondrand, WESTWAND, witkolom, type Wanddeel } from './wandvorm';

/** Brede latten, ruim uit elkaar: van dichtbij zie je hoe een lijn van lat naar lat springt. */
const [LAT_M, LAT_HALF, LAT_HOOG] = [0.42, 0.055, 0.24];
/** Net onder de kantoorvloer erboven, anders zie je die tussen de latten door. */
const DONKER_Y = NOORDHAL_Y + 0.17;
/** Om een zuil is het plafond glad. */
const ZUIL_VRIJ_M = 2.7;
/** Dit stuk van de grote kaart hangt hier, bijna drie keer zo groot. */
const KAARTDEEL = { v: 0.42, u: 0.34, breed: 0.0078, lang: 0.0061 };

const { noord, zuid } = NOORDHAL;
const [WESTRAND, EILANDRAND] = [plafondrand(WESTWAND), plafondrand(EILANDWAND)];
/** Tot hier zijn de latten vrij van het glas. */
const LOS_M = 0.12;

/** Waar het wit rond The Döner Company overgaat in de latten: een grote boog van de winkels naar de ronde kop van het eiland. */
const GRENS_U = -67;
const KOP = EILANDRAND.findIndex(([v, u]) => v > 5 && u < -58);
const GRENS_WEST: Punt = [WESTRAND.find(([, u]) => u > GRENS_U)![0], GRENS_U];
const GRENS = boog(GRENS_WEST, [-5, GRENS_U], [0.5, EILANDRAND[KOP]![1] - 0.4], EILANDRAND[KOP]!);
/** Vanaf hier zakt het wit naar de doorgang. */
const ZAKT_U = -51;
/** Zo ver ligt het plafond over de rand van de bocht heen, zodat er geen kier tussen zit. */
const OVER_M = 0.08;

const BINNEN: readonly Punt[] = [
  ...GRENS, ...EILANDRAND.slice(KOP + 1), [GLAS_V - LOS_M, zuid], ...GLASGANG.map(([v, u]): Punt => [v - LOS_M, u]),
  [SCHUIN[1][0] - LOS_M, noord + LOS_M], [WESTRAND[0]![0], noord + LOS_M], ...WESTRAND.filter(([, u]) => u > noord + LOS_M && u < GRENS_U),
];
const opKaart = (v: number, u: number): Punt =>
  [KAARTDEEL.v + (v - NOORDHAL.west) * KAARTDEEL.breed, KAARTDEEL.u + (zuid - u) * KAARTDEEL.lang];

/** Ligt hier een lat? */
export const onderLatten = (v: number, u: number): boolean =>
  ligtIn([v, u], BINNEN) && NOORDZUILEN.every(([zv, zu]) => Math.hypot(v - zv, u - zu) > ZUIL_VRIJ_M);

function stukken(u: number, fijn = 0.1): [number, number][] {
  const uit: [number, number][] = [];
  let begin: number | null = null;
  for (let v = NOORDHAL.west; v <= GLAS_V + fijn; v += fijn) {
    const lat = onderLatten(v, u);
    if (lat) begin ??= v;
    else if (begin !== null) {
      uit.push([begin, v - fijn]);
      begin = null;
    }
  }
  return uit;
}

/** Vlakke latten boven de noordhal, in dezelfde vorm en met dezelfde kaart als die van de grote hal. */
export function legNoordlatten(vlak: Oppervlak, effen: Punt) {
  for (let u = NOORDHAL.noord + LAT_M; u < NOORDHAL.zuid; u += LAT_M) {
    for (const [a, b] of stukken(u)) {
      const [laag, hoog] = [NOORDHAL_Y, NOORDHAL_Y + LAT_HOOG];
      for (const kant of [-1, 1]) {
        const [z, verder] = [u + kant * LAT_HALF, u + kant * LAT_M];
        vlak.vierhoek(
          [[a, laag, z], [b, laag, z], [b, hoog, z], [a, hoog, z]],
          [opKaart(a, u), opKaart(b, u), opKaart(b, verder), opKaart(a, verder)],
          [1, 1, 0.75, 0.75],
        );
      }
      vlak.vierhoek(
        [[a, laag, u - LAT_HALF], [b, laag, u - LAT_HALF], [b, laag, u + LAT_HALF], [a, laag, u + LAT_HALF]],
        [effen, effen, effen, effen],
      );
    }
  }
}

/** Ronde lampen tussen de latten. */
export function noordlampen(): Punt[] {
  const plekken: Punt[] = [];
  for (let rij = 0; rij < 21; rij++) {
    const u = NOORDHAL.noord + LAT_M * (3.5 + rij * 6);
    for (let v = NOORDHAL.west + 2.1 + (rij % 2) * 1.2; v < GLAS_V; v += 2.4) if (onderLatten(v, u)) plekken.push([v, u]);
  }
  return plekken;
}

/** Ronde lampen in het witte plafond rond The Döner Company en in de doorgang. */
export const witlampen = (): Punt[] => [
  [-8.6, -63.4], [-5.2, -61.2], [-1.6, -61], [-8.8, -59], [-8.8, -54], [-5.6, -50.6], [-7, -46.8], [-4.6, -44.6], [-6.6, -42.2],
];

const WIT = { kleur: '#f2f4f5', ruw: 0.6 };

/** De bocht van de wand naar het plafond. */
function bochten(wit: Oppervlak, wand: readonly Wanddeel[]) {
  for (const { punten, winkel } of wand) {
    const kolommen = punten.map((punt) => witkolom(punt, winkel));
    for (let i = 1; i < kolommen.length; i++) {
      const [links, rechts] = [kolommen[i - 1]!, kolommen[i]!];
      for (let k = 1; k < links.length; k++) {
        wit.vierhoek([links[k - 1]!, rechts[k - 1]!, rechts[k]!, links[k]!], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
  }
}

/** Waar de rand van het plafond bij `u` ligt; in de doorgang loopt die van noord naar zuid. */
function randBij(rand: readonly Punt[], u: number): number {
  for (let i = 1; i < rand.length; i++) {
    const [[v0, u0], [v1, u1]] = [rand[i - 1]!, rand[i]!];
    if (u0 !== u1 && Math.min(u0, u1) <= u && u <= Math.max(u0, u1)) return v0 + ((v1 - v0) * (u - u0)) / (u1 - u0);
  }
  return rand[0]![0];
}

/** Het gladde plafond: vlak rond The Döner Company, en daarna zakkend door de doorgang. */
function witveld(wit: Oppervlak) {
  const doorgang = (rand: readonly Punt[]) => rand.filter(([v, u]) => u > ZAKT_U && u < zuid && v < 2).map(([, u]) => u);
  const west = (u: number) => randBij(WESTRAND, u) - OVER_M;
  const oost = (u: number) => randBij(EILANDRAND, u) + OVER_M;
  wit.vlak([
    ...GRENS, ...EILANDRAND.slice(0, KOP).filter(([, u]) => u < ZAKT_U).toReversed(),
    [oost(ZAKT_U), ZAKT_U], [west(ZAKT_U), ZAKT_U],
    ...WESTRAND.filter(([, u]) => u > GRENS_U && u < ZAKT_U).toReversed(),
  ], NOORDHAL_Y);
  const us = [...new Set([ZAKT_U, ...doorgang(WESTRAND), ...doorgang(EILANDRAND), zuid])].toSorted((a, b) => a - b);
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1]!, us[i]!];
    const [ya, yb] = [a, b].map((u) => plafondhoogte([-5, u])) as [number, number];
    wit.vierhoek([[west(a), ya, a], [west(b), yb, b], [oost(b), yb, b], [oost(a), ya, a]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

/** Witte bocht van de wand naar het plafond, het gladde deel rond The Döner Company en het donker boven de latten. */
export function bouwNoordplafond(plaats: Bouwplaats) {
  const wit = new Oppervlak();
  for (const wand of [EILANDWAND, WESTWAND]) bochten(wit, wand);
  witveld(wit);
  // Een zuil in het witte veld heeft geen eigen wit nodig.
  const tussenLatten = NOORDZUILEN.filter((zuil) => ligtIn(zuil, BINNEN));
  for (const [v, u] of tussenLatten) wit.vlak(cirkel(v, u, ZUIL_VRIJ_M + 0.05, 28), NOORDHAL_Y + 0.01);
  plaats.lak(verf(glad(wit.bouw()), WIT));
  // Boven de rand is het donker, ook van opzij gezien.
  plaats.vlak('beton').wand([...BINNEN, BINNEN[0]!], NOORDHAL_Y, DONKER_Y, { onder: 0.04, boven: 0.04 });
  plaats.vlak('beton').vlak(BINNEN, DONKER_Y, [], 0.04);
}
