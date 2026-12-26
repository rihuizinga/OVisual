import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { buis, doos, stang, verf, type Drie, type Verf, type Vorm } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import { licht } from '../../onderdelen/verven';
import type { Halplan, Vak } from '../halplan';
import type { Dakvorm } from './dakvorm';
import { raakt } from './ingangen';

/** Zo ver steekt het dak buiten de gevel. */
export const OVERSTEK_M = 3;
const DIK_M = 0.7;
const STAP_M = 3;
/** Banen dak met daartussen een strook glas, in de lengte van de hal. */
const BAAN_M = 9;
const LICHTSTRAAT_M = 1.8;
const LAT_M = 1.5;

const verdeel = (van: number, tot: number, stap: number) => {
  const delen = Math.max(1, Math.round((tot - van) / stap));
  return Array.from({ length: delen + 1 }, (_, i) => van + ((tot - van) * i) / delen);
};

/** Gebogen baan met zachte overgangen; `kant` 1 kijkt omhoog. */
function baan(vs: readonly number[], us: readonly number[], hoogte: Dakvorm, kant: 1 | -1, stijl: Verf): Vorm {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(vs.flatMap((v) => us.flatMap((u) => [v, hoogte(v, u), u])), 3));
  const index: number[] = [];
  for (let i = 1; i < vs.length; i++) {
    for (let k = 1; k < us.length; k++) {
      const [a, b, c, d] = [(i - 1) * us.length + k - 1, (i - 1) * us.length + k, i * us.length + k, i * us.length + k - 1];
      index.push(...(kant > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
  }
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

/** Smalle latten onder het plafond: ze laten de golf zien. */
function latten(plaats: Bouwplaats, vs: readonly number[], [u0, u1]: readonly [number, number], hoogte: Dakvorm, stijl: Verf) {
  for (const u of verdeel(u0 + 0.3, u1 - 0.3, LAT_M)) {
    for (const opzij of [-0.05, 0.05]) {
      const lat = new THREE.BufferGeometry();
      lat.setAttribute('position', new THREE.Float32BufferAttribute(vs.flatMap((v) => {
        const y = hoogte(v, u);
        return [v, y, u + opzij, v, y - 0.28, u + opzij];
      }), 3));
      const kant = opzij > 0;
      lat.setIndex(vs.slice(1).flatMap((_, i) => {
        const [a, b, c, d] = [i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2];
        return kant ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
      }));
      lat.computeVertexNormals();
      plaats.lak(verf(lat, stijl));
    }
    plaats.lak(baan(vs, [u - 0.05, u + 0.05], (v, langs) => hoogte(v, langs) - 0.28, -1, stijl));
  }
}

function daklijst(plaats: Bouwplaats, vs: readonly number[], us: readonly number[], hoogte: Dakvorm, stijl: Verf) {
  const rand: Punt[] = [
    ...vs.map((v): Punt => [v, us[0]!]), ...us.map((u): Punt => [vs.at(-1)!, u]),
    ...vs.toReversed().map((v): Punt => [v, us.at(-1)!]), ...us.toReversed().map((u): Punt => [vs[0]!, u]),
  ];
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(rand.slice(1).flatMap(([v, u], i) => {
    const [av, au] = rand[i]!;
    const [y0, y1] = [hoogte(av, au), hoogte(v, u)];
    return [av, y0 - 0.1, au, v, y1 - 0.1, u, v, y1 + DIK_M, u, av, y0 + DIK_M, au];
  }), 3));
  vorm.setIndex(rand.slice(1).flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)));
  vorm.computeVertexNormals();
  plaats.lak(verf(vorm, stijl));
}

/** Dak in banen met daartussen lichtstraten van glas. Hoogte en indeling zijn een schatting. */
export function* legDak(plaats: Bouwplaats, { v, u }: Halplan, hoogte: Dakvorm, { dakkleur, lamp }: Pick<Identiteit, 'dakkleur' | 'lamp'>) {
  const vs = verdeel(v[0] - OVERSTEK_M, v[1] + OVERSTEK_M, STAP_M);
  const [u0, u1] = [u[0] - OVERSTEK_M, u[1] + OVERSTEK_M];
  const aantal = Math.max(1, Math.round((u1 - u0 + LICHTSTRAAT_M) / (BAAN_M + LICHTSTRAAT_M)));
  const breed = (u1 - u0 - (aantal - 1) * LICHTSTRAAT_M) / aantal;
  const plafond: Verf = { kleur: dakkleur, ruw: 0.8 };
  const boven: Verf = { kleur: '#b9bcba', ruw: 0.85 };
  for (let i = 0; i < aantal; i++) {
    const van = u0 + i * (breed + LICHTSTRAAT_M);
    const us = verdeel(van, van + breed, STAP_M);
    plaats.lak(baan(vs, us, hoogte, -1, plafond), baan(vs, us, (a, b) => hoogte(a, b) + DIK_M, 1, boven));
    latten(plaats, verdeel(vs[0]!, vs.at(-1)!, STAP_M * 2), [van, van + breed], hoogte, plafond);
    yield;
    if (i === aantal - 1) continue;
    lichtstraat(plaats, vs, van + breed, hoogte, plafond, lamp);
  }
  daklijst(plaats, vs, verdeel(u0, u1, STAP_M), hoogte, plafond);
}

function lichtstraat(plaats: Bouwplaats, vs: readonly number[], u: number, hoogte: Dakvorm, stijl: Verf, lamp: string) {
  const [links, rechts] = [u, u + LICHTSTRAAT_M];
  const punt = (v: number, langs: number, omhoog: number): Drie => [v, hoogte(v, langs) + omhoog, langs];
  const uv: [Punt, Punt, Punt, Punt] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  vs.slice(1).forEach((v, i) => {
    const w = vs[i]!;
    plaats.vlak('glas').vierhoek([punt(w, links, DIK_M), punt(v, links, DIK_M), punt(v, rechts, DIK_M), punt(w, rechts, DIK_M)], uv);
  });
  for (const langs of [links, rechts]) {
    const kant = langs === links ? -1 : 1;
    const wand = new THREE.BufferGeometry();
    wand.setAttribute('position', new THREE.Float32BufferAttribute(vs.flatMap((v) => [...punt(v, langs, 0), ...punt(v, langs, DIK_M)]), 3));
    wand.setIndex(vs.slice(1).flatMap((_, i) => [i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1]));
    wand.computeVertexNormals();
    const lijn = langs + kant * 0.25;
    plaats.lak(verf(wand, stijl), baan(vs, [lijn - 0.06, lijn + 0.06], (a, b) => hoogte(a, b) - 0.3, -1, licht(lamp, 0.9)));
  }
  for (const v of verdeel(vs[0]! + 3, vs.at(-1)! - 3, 6)) {
    plaats.lak(doos([0.12, 0.2, LICHTSTRAAT_M], [v, hoogte(v, u) + DIK_M - 0.25, u + LICHTSTRAAT_M / 2], stijl));
  }
}

const RASTER: readonly [number, number] = [18, 15];
const RUIM_M = 1.1;
const SCHUIF_M = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];

/** Slanke kolommen waar ze niemand in de weg staan. Geeft terug waar ze staan. */
export function zetKolommen(
  plaats: Bouwplaats,
  hal: Halplan,
  hoogte: Dakvorm,
  { staal, kolom }: Pick<Identiteit, 'staal' | 'kolom'>,
  bezet: readonly Vak[],
): Punt[] {
  const verfje: Verf = { kleur: staal, ruw: 0.4, metaal: 0.15 };
  const plekken = plaats.plekken.map(({ x, z }) => plaats.stelsel.naarLokaal([x, z]));
  const vrij = (v: number, u: number) => !bezet.some((vak) => raakt(vak, [v - RUIM_M, u - RUIM_M, v + RUIM_M, u + RUIM_M]))
    && plekken.every(([pv, pu]) => Math.hypot(pv - v, pu - u) > 1.8);
  const uit: Punt[] = [];
  const randvrij = 5;
  for (const v of verdeel(hal.v[0] + randvrij, hal.v[1] - randvrij, RASTER[0])) {
    for (const u of verdeel(hal.u[0] + randvrij, hal.u[1] - randvrij, RASTER[1])) {
      const plek = SCHUIF_M.flatMap((dv) => SCHUIF_M.map((du): Punt => [v + dv, u + du]))
        .toSorted((a, b) => Math.hypot(a[0] - v, a[1] - u) - Math.hypot(b[0] - v, b[1] - u)).find((punt) => vrij(...punt));
      if (plek) uit.push(plek);
    }
  }
  for (const [v, u] of uit) {
    const top = hoogte(v, u);
    const vork = kolom === 'boom' ? 2.6 : 0;
    plaats.lak(buis(0.34, 0.12, [v, hal.y, u], verfje, 14), buis(0.24, top - vork - hal.y, [v, hal.y, u], verfje, 14, 0.19));
    if (vork) for (const [dv, du] of [[2.1, 1.6], [-2.1, 1.6], [2.1, -1.6], [-2.1, -1.6]] as const) {
      plaats.lak(stang([v, top - vork - 0.05, u], [v + dv, hoogte(v + dv, u + du) + 0.05, u + du], 0.09, verfje, 8));
    }
    plaats.hindernis(rechthoek(v - 0.25, u - 0.25, v + 0.25, u + 0.25), hal.y, top);
    plaats.contact([[v - 0.6, u - 0.6], [v + 0.6, u - 0.6], [v + 0.6, u + 0.6], [v - 0.6, u + 0.6]], hal.y);
  }
  return uit;
}
