import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { reeks } from '../../basis/stelsel';
import { buis, stang, type Drie, type Verf } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import type { Halplan } from '../halplan';
import type { Stationskaart } from '../meetKaart';
import { sneden } from './aanvullen';
import { trek } from './trek';

const STAP_M = 3;
/** Korter is het een brug over de sporen en geen hal waar treinen in staan. */
const LANG_M = 40;
/** Verder buiten de perrons hoort de kap bij een ander gebouw, zoals de stationshal aan de straat. */
const BUITEN_M = 6;
/** Zoveel mag een lijn kolommen per stap verschuiven. */
const VOLG_M = 4;
const SPANT_M = 9;
/** Een kolom staat nooit dichter bij het hart van een spoor. */
const VAN_SPOOR_M = 2.6;

/** Hoogtes boven het perron en overspanningen; de bron kent ze niet, dus dit is een schatting. */
const VORM = {
  boog: { voet: 6.5, kap: 0.3, breed: 30, delen: 12, glas: [0.25, 0.75] },
  plat: { voet: 9.5, kap: 0.03, breed: 20, delen: 4, glas: [0.25, 0.75] },
} as const;

/** Dwarsdoorsnede op één plek: de lijnen waar het dak op rust, van lage naar hoge v. */
interface Rij {
  u: number;
  lijnen: number[];
}

export interface Hallendak {
  soort: keyof typeof VORM;
  y: number;
  rijen: readonly Rij[];
}

/** Middens van de perrons dwars op het spoor. */
const middens = ({ perrons, stelsel }: Stationskaart, u: number) => perrons.filter(({ klein }) => !klein)
  .flatMap(({ vloer }) => sneden(vloer.vlak.map(stelsel.naarLokaal), u)).filter(({ van, tot }) => tot - van > 3)
  .map(({ van, tot }) => ({ van, tot, midden: (van + tot) / 2 })).toSorted((a, b) => a.midden - b.midden);

type Doorsnede = { u: number; van: number; tot: number; perrons: number[] };

/** Het stuk kap dat hier over minstens twee perrons ligt. */
function meetRij(kaart: Stationskaart, u: number, hal: Halplan | null): Doorsnede | null {
  if (hal && u > hal.u[0] - 1 && u < hal.u[1] + 1) return null;
  const perrons = middens(kaart, u);
  for (const { van, tot } of kaart.kappen.flatMap((kap) => sneden(kap, u)).toSorted((a, b) => b.tot - b.van - (a.tot - a.van))) {
    const onder = perrons.filter(({ midden }) => midden > van && midden < tot);
    // Zijden van één eilandperron die de kaart los tekent, tellen als één.
    if (onder.length < 2 || onder.at(-1)!.midden - onder[0]!.midden < 12) continue;
    return {
      u, perrons: onder.map(({ midden }) => midden),
      van: Math.max(van, onder[0]!.van - BUITEN_M), tot: Math.min(tot, onder.at(-1)!.tot + BUITEN_M),
    };
  }
  return null;
}

/** Kiest perrons als steunpunt, zo dat elke overspanning breed genoeg is. */
function kiesSteun({ van, tot, perrons }: Doorsnede, breed: number): number[] {
  const steun: number[] = [];
  for (const midden of perrons) if (midden - (steun.at(-1) ?? van) >= breed && tot - midden >= breed / 2) steun.push(midden);
  return steun;
}

/** Laat de steunlijnen met de perrons meelopen. */
function volg(rijen: readonly Doorsnede[], breed: number): Rij[] {
  const half = Math.floor(rijen.length / 2);
  const uit: Rij[] = [];
  const loop = (reeksRijen: readonly Doorsnede[], begin: number[]) => {
    let steun = begin;
    for (const { u, van, tot, perrons } of reeksRijen) {
      steun = steun.map((v) => perrons.toSorted((a, b) => Math.abs(a - v) - Math.abs(b - v)).find((m) => Math.abs(m - v) < VOLG_M) ?? v);
      uit.push({ u, lijnen: [van, ...steun, tot] });
    }
  };
  const begin = kiesSteun(rijen[half]!, breed);
  loop(rijen.slice(half), begin);
  loop(rijen.slice(0, half).toReversed(), begin);
  return uit.toSorted((a, b) => a.u - b.u);
}

/** Zoekt grote kappen over meer perrons tegelijk, zoals in Amsterdam en Rotterdam. De omtrek komt van de kaart. */
export function zoekHallendaken(kaart: Stationskaart, hal: Halplan | null, dak: Identiteit['dak']): Hallendak[] {
  const soort = dak === 'boog' ? 'boog' : 'plat';
  const us = kaart.kappen.flat().map(([, u]) => u);
  if (us.length === 0) return [];
  const stukken: Doorsnede[][] = [[]];
  for (const u of reeks(Math.min(...us) + 0.5, Math.max(...us) - 0.5, STAP_M)) {
    const rij = meetRij(kaart, u, hal);
    if (rij) stukken.at(-1)!.push(rij);
    else if (stukken.at(-1)!.length > 0) stukken.push([]);
  }
  return stukken.filter((stuk) => stuk.length * STAP_M > LANG_M)
    .map((stuk) => ({ soort, y: kaart.perronY, rijen: volg(stuk, VORM[soort].breed) }));
}

const profiel = ({ soort, y }: Hallendak, breed: number, t: number) => {
  const { voet, kap } = VORM[soort];
  return y + voet + breed * kap * Math.sin(Math.PI * t) ** 0.8;
};

const rijBij = ({ rijen }: Hallendak, u: number) => rijen.find((rij) => Math.abs(rij.u - u) <= STAP_M / 2 + 0.01) ?? null;

/** Hoogte van het dak boven een plek, of null als het daar niet ligt. */
export function dakhoogte(daken: readonly Hallendak[], v: number, u: number): number | null {
  for (const dak of daken) {
    const lijnen = rijBij(dak, u)?.lijnen ?? [];
    const i = lijnen.findIndex((tot, k) => k > 0 && v >= lijnen[k - 1]! && v <= tot);
    if (i > 0) return profiel(dak, lijnen[i]! - lijnen[i - 1]!, (v - lijnen[i - 1]!) / (lijnen[i]! - lijnen[i - 1]!));
  }
  return null;
}

/** Rust het dak hier op dit perron? Dan staan er kolommen tot aan het dak. */
export const isSteun = (daken: readonly Hallendak[], v: number, u: number) =>
  daken.some((dak) => rijBij(dak, u)?.lijnen.slice(1, -1).some((lijn) => Math.abs(lijn - v) < 1) ?? false);

function kolommenOpRand(plaats: Bouwplaats, dak: Hallendak, totSpoor: (x: number, z: number) => number, stijl: Verf) {
  for (let i = 0; i < dak.rijen.length; i += (SPANT_M * 2) / STAP_M) {
    const { u, lijnen } = dak.rijen[i]!;
    for (const v of [lijnen[0]! + 0.3, lijnen.at(-1)! - 0.3]) {
      const [x, z] = plaats.stelsel.naarWereld(v, u);
      // Op een perron staan de kolommen op de middenlijn, niet langs de rand.
      const opVloer = plaats.vloeren.some(({ vlak }) => ligtDichtbij([x, z], vlak));
      if (opVloer || totSpoor(x, z) < VAN_SPOOR_M) continue;
      plaats.lak(buis(0.3, profiel(dak, 0, 0) - dak.y + 1, [v, dak.y - 1, u], stijl, 10));
      plaats.hindernis([[v - 0.3, u - 0.3], [v + 0.3, u - 0.3], [v + 0.3, u + 0.3], [v - 0.3, u + 0.3]], dak.y - 1, dak.y + 4);
    }
  }
}

/** Ligt een punt binnen het kader van een vloer, met een meter ruimte? */
function ligtDichtbij([x, z]: Punt, vlak: readonly Punt[]): boolean {
  const [xs, zs] = [vlak.map(([a]) => a), vlak.map(([, b]) => b)];
  return x > Math.min(...xs) - 1 && x < Math.max(...xs) + 1 && z > Math.min(...zs) - 1 && z < Math.max(...zs) + 1;
}

/** Glazen waaier boven de sporen, waar de boog begint en eindigt; de treinen rijden eronderdoor. */
function legKopgevel(plaats: Bouwplaats, delen: number, punt: (t: number) => Drie, stijl: Verf) {
  const voet = punt(0)[1];
  for (let i = 0; i < delen; i++) {
    const [a, b] = [punt(i / delen), punt((i + 1) / delen)];
    plaats.vlak('glas').vierhoek([[a[0], voet, a[2]], [b[0], voet, b[2]], b, a], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (i > 0) plaats.lak(stang([a[0], voet, a[2]], a, 0.08, stijl, 4));
  }
  plaats.lak(stang(punt(0), punt(1), 0.16, stijl, 4));
}

/** Bouwt het dak: spanten om de negen meter, dichte banen bij de voet en glas in het midden. */
export function* bouwHallendak(
  plaats: Bouwplaats, dak: Hallendak, totSpoor: (x: number, z: number) => number, { dakkleur, staal }: Identiteit,
) {
  const { delen, glas } = VORM[dak.soort];
  const [plaat, spant]: Verf[] = [{ kleur: dakkleur, ruw: 0.8 }, { kleur: staal, ruw: 0.5, metaal: 0.2 }];
  const { rijen } = dak;
  const punt = ({ u, lijnen }: Rij, k: number, t: number): Drie => {
    const [a, b] = [lijnen[k]!, lijnen[k + 1]!];
    return [a + (b - a) * t, profiel(dak, b - a, t), u];
  };
  for (let k = 0; k < rijen[0]!.lijnen.length - 1; k++) {
    for (let i = 0; i < delen; i++) {
      const [t0, t1] = [i / delen, (i + 1) / delen];
      const open = t0 >= glas[0] - 0.01 && t1 <= glas[1] + 0.01;
      if (!open) {
        const bij = new Map(rijen.map((rij) => [rij.u, [t0, t1].map((t) => punt(rij, k, t)).map(([v, y]) => ({ v, y }))]));
        plaats.lak(trek(rijen.map(({ u }) => u), (u) => bij.get(u)!, plaat!));
        continue;
      }
      for (let r = 1; r < rijen.length; r++) {
        const [a, b] = [rijen[r - 1]!, rijen[r]!];
        plaats.vlak('glas').vierhoek([punt(a, k, t0), punt(a, k, t1), punt(b, k, t1), punt(b, k, t0)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
    for (let r = 0; r < rijen.length; r += SPANT_M / STAP_M) {
      const rij = rijen[r]!;
      for (let i = 0; i < delen; i++) plaats.lak(stang(punt(rij, k, i / delen), punt(rij, k, (i + 1) / delen), 0.14, spant!, 4));
    }
    // Goot en gordingen in de lengte.
    for (const t of [0, ...glas, 1]) {
      for (let r = 6; r < rijen.length + 5; r += 6) {
        const [a, b] = [rijen[r - 6]!, rijen[Math.min(r, rijen.length - 1)]!];
        if (a !== b) plaats.lak(stang(punt(a, k, t), punt(b, k, t), t === 0 || t === 1 ? 0.2 : 0.09, spant!, 4));
      }
    }
    if (dak.soort === 'boog') for (const rij of [rijen[0]!, rijen.at(-1)!]) legKopgevel(plaats, delen, (t) => punt(rij, k, t), spant!);
    yield;
  }
  kolommenOpRand(plaats, dak, totSpoor, spant!);
}
