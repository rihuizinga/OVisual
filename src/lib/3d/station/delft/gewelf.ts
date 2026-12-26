import * as THREE from 'three';
import { laatTekeningLos } from '../../licht/zuinig';
import type { Werk } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import { metBinnenlicht } from '../basis/binnenlicht';
import type { Bouwplaats } from '../basis/bouwplaats';
import { Oppervlak } from '../basis/oppervlak';
import { doorsnede, reeks } from '../basis/stelsel';
import { tekenvel } from '../basis/tekenvel';
import { KAART_PX, tekenKaart } from './kaart';
import { GEVEL_Y, HAL } from './plan';
import { hangLampen, lampplekken } from './zuilen/lampen';
import { bouwZuilen } from './zuilen/zuilen';

/** Kolommen in de hal, buiten de looproutes van de poortjes, liften en deuren. */
export const KOLOMMEN: Punt[] = [
  [-14.3, -20],
  [14.3, -20],
  [-14.3, -8.4],
  [14.3, -8.4],
  [-14.3, 9.4],
  [14.3, 9.4],
  [5.2, -35],
  [-14.3, -35],
];
/** Latten van 7 bij 20 centimeter, 30 centimeter uit elkaar; ertussen zie je het donkere dak. */
const LAMEL_HOOG = 0.2;
const HALF_DIK = 0.035;
const TUSSEN = 0.3;
/** Uithoeken van de kaart in de hal: links, noord, breed en lang. */
const KAART = { v: -27, u: -46, b: 50.4, l: 64.2 };

/** Onderkant van het gewelf: hoog in het midden, laag waar een kolom het plafond raakt. */
export function gewelfhoogte(v: number, u: number): number {
  let dal = 0;
  for (const [kv, ku] of KOLOMMEN) dal = Math.max(dal, Math.exp(-((v - kv) ** 2 + (u - ku) ** 2) / 26));
  const golf = 0.45 * Math.sin(v / 6.5) * Math.cos(u / 8);
  return 8 - 2.75 * dal + golf * (1 - dal);
}

/** Dunne staande lamellen met de kaart erop; samen vormen ze het gewelf. */
function* lamellen(): Werk<THREE.BufferGeometry> {
  const vlak = new Oppervlak();
  const op = (v: number, u: number): Punt => [(v - KAART.v) / KAART.b, 1 - (u - KAART.u) / KAART.l];
  for (let u = KAART.u + 0.3; u < 17.6; u += TUSSEN) {
    const rand = doorsnede(HAL, u);
    if (!rand) continue;
    const vs = reeks(rand[0] + 0.15, rand[1] - 0.15, 1.6);
    for (let i = 1; i < vs.length; i++) {
      const [a, b] = [vs[i - 1]!, vs[i]!];
      const [ya, yb, uva, uvb] = [gewelfhoogte(a, u), gewelfhoogte(b, u), op(a, u), op(b, u)];
      for (const z of [u - HALF_DIK, u + HALF_DIK]) {
        vlak.vierhoek(
          [
            [a, ya, z],
            [b, yb, z],
            [b, yb + LAMEL_HOOG, z],
            [a, ya + LAMEL_HOOG, z],
          ],
          [uva, uvb, uvb, uva],
          [1, 1, 0.72, 0.72],
        );
      }
      vlak.vierhoek(
        [
          [a, ya, u - HALF_DIK],
          [b, yb, u - HALF_DIK],
          [b, yb, u + HALF_DIK],
          [a, ya, u + HALF_DIK],
        ],
        [uva, uvb, uvb, uva],
      );
    }
    yield;
  }
  return vlak.bouw();
}

export function* bouwGewelf(plaats: Bouwplaats): Werk<void> {
  const map = new THREE.CanvasTexture(tekenvel(...KAART_PX, tekenKaart));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  laatTekeningLos(map);
  const materiaal = metBinnenlicht(
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.45,
      side: THREE.DoubleSide,
      vertexColors: true,
      emissive: '#ffffff',
      emissiveMap: map,
      emissiveIntensity: 0.08,
    }),
    plaats.materialen.licht,
  );
  const gewelf = new THREE.Mesh(yield* lamellen(), materiaal);
  gewelf.receiveShadow = true;
  plaats.los(gewelf);
  plaats.vlak('beton').vlak(HAL, GEVEL_Y - 0.25, [], 0.5);
  bouwZuilen(plaats, KOLOMMEN, gewelfhoogte);
  const lampen = lampplekken(KAART.u + 0.3 + TUSSEN / 2, 17.2).filter((plek) =>
    KOLOMMEN.every(([v, u]) => Math.hypot(plek[0] - v, plek[1] - u) > 2.3));
  hangLampen(plaats, lampen, KOLOMMEN, gewelfhoogte);
}
