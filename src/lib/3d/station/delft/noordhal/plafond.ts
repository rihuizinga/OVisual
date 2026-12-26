import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { verf } from '../../basis/vormen';
import { cirkel } from '../plafond/vorm';
import { BOCHT_M, BOCHT_Y, NOORDHAL, NOORDHAL_Y, NOORDZUILEN, RAND, schuif, ZIJ_HOOG, zijplafonds } from './plan';

/** Brede latten, ruim uit elkaar: van dichtbij zie je hoe een lijn van lat naar lat springt. */
const [LAT_M, LAT_HALF, LAT_HOOG] = [0.42, 0.055, 0.24];
/** Om een zuil is het plafond glad. */
const ZUIL_VRIJ_M = 2.7;
const BOCHT_STAPPEN = 5;
/** Tussen de bocht en de latten loopt een smalle vlakke rand. */
const VLAK_M = 0.4;
/** Dit stuk van de grote kaart hangt hier, bijna drie keer zo groot. */
const KAARTDEEL = { v: 0.42, u: 0.34, breed: 0.0078, lang: 0.0061 };

const BINNEN = schuif(RAND, () => BOCHT_M + VLAK_M);
const opKaart = (v: number, u: number): Punt =>
  [KAARTDEEL.v + (v - NOORDHAL.west) * KAARTDEEL.breed, KAARTDEEL.u + (NOORDHAL.zuid - u) * KAARTDEEL.lang];

/** Ligt hier een lat? */
export const onderLatten = (v: number, u: number): boolean =>
  ligtIn([v, u], BINNEN) && NOORDZUILEN.every(([zv, zu]) => Math.hypot(v - zv, u - zu) > ZUIL_VRIJ_M);

function stukken(u: number, fijn = 0.1): [number, number][] {
  const uit: [number, number][] = [];
  let begin: number | null = null;
  for (let v = NOORDHAL.west; v <= NOORDHAL.oost + fijn; v += fijn) {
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
    for (let v = NOORDHAL.west + 2.1 + (rij % 2) * 1.2; v < NOORDHAL.oost; v += 2.4) if (onderLatten(v, u)) plekken.push([v, u]);
  }
  return plekken;
}

const WIT = { kleur: '#f3f0e8', ruw: 0.6 };
/** Naast elkaar liggende vlakken delen hun hoeken, zodat het licht vloeiend over de bocht loopt. */
function glad(vorm: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const naam of ['uv', 'normal', 'color']) vorm.deleteAttribute(naam);
  const heel = mergeVertices(vorm, 0.001);
  heel.computeVertexNormals();
  return heel;
}

/** Witte bocht van de wand naar het plafond, de vlakke rand eromheen en het donker boven de latten. */
export function bouwNoordplafond(plaats: Bouwplaats) {
  const wit = new Oppervlak();
  const lijn = (stap: number) => {
    const hoek = (stap / BOCHT_STAPPEN) * (Math.PI / 2);
    return { rand: schuif(RAND, () => BOCHT_M * (1 - Math.cos(hoek))), y: BOCHT_Y + (NOORDHAL_Y - BOCHT_Y) * Math.sin(hoek) };
  };
  const strook = (a: ReturnType<typeof lijn>, b: ReturnType<typeof lijn>) => {
    for (let i = 1; i < RAND.length; i++) {
      const punt = ({ rand, y }: typeof a, k: number) => [rand[k]![0], y, rand[k]![1]] as const;
      wit.vierhoek([punt(a, i - 1), punt(a, i), punt(b, i), punt(b, i - 1)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };
  for (let stap = 1; stap <= BOCHT_STAPPEN; stap++) strook(lijn(stap - 1), lijn(stap));
  strook(lijn(BOCHT_STAPPEN), { rand: BINNEN, y: NOORDHAL_Y });
  for (const [v, u] of NOORDZUILEN) wit.vlak(cirkel(v, u, ZUIL_VRIJ_M + 0.05, 28), NOORDHAL_Y + 0.01);
  for (const vlak of zijplafonds()) wit.vlak(vlak, ZIJ_HOOG);
  plaats.lak(verf(glad(wit.bouw()), WIT));
  // Boven de rand is het donker, ook van opzij gezien.
  plaats.vlak('beton').wand([...BINNEN, BINNEN[0]!], NOORDHAL_Y, NOORDHAL_Y + 0.55, { onder: 0.04, boven: 0.04 });
  plaats.vlak('beton').vlak(RAND, NOORDHAL_Y + 0.55, [], 0.04);
}
