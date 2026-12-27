import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import type { Bouwplaats } from '../basis/bouwplaats';
import { HAL, HALDAK_Y } from './plan';
import { bouwDakraam, bouwGladGewelf } from './plafond/glad';
import { KAART, maakLatstof, maakLatten, TUSSEN } from './plafond/latten';
import { binnenDakraam, cirkel, DAKRAAM, gewelfhoogte, KOLOMMEN } from './plafond/vorm';
import { hangLampen, lampplekken } from './zuilen/lampen';
import { bouwZuilen } from './zuilen/zuilen';

/** Van buiten zie je de latten pas als je dicht bij het glas staat. */
const VAN_BUITEN_M = 20;

/** Het plafond van de hal: latten met de oude kaart, glad wit gewelf eromheen, een rond dakraam, lampen en de zuilen. */
export function* bouwGewelf(plaats: Bouwplaats): Werk<void> {
  plaats.laag = 'boven';
  const latten = new THREE.Mesh(yield* maakLatten(), maakLatstof(plaats.materialen.licht));
  latten.receiveShadow = true;
  plaats.bewegers.push({ laag: 'boven', groep: latten, vanBuiten: VAN_BUITEN_M, ververs: () => {} });
  yield;
  bouwGladGewelf(plaats);
  bouwDakraam(plaats);
  // Boven de latten is het zwart.
  plaats.vlak('beton').vlak(HAL, HALDAK_Y - 0.15, [cirkel(DAKRAAM.v, DAKRAAM.u, DAKRAAM.rand - 0.1)], 0.04);
  bouwZuilen(plaats, KOLOMMEN, gewelfhoogte, { kelk: false });
  const lampen = lampplekken(KAART.u + TUSSEN * 1.5, 17.2).filter(([v, u]) =>
    binnenDakraam(v, u) < -0.3 && KOLOMMEN.every(([kv, ku]) => Math.hypot(v - kv, u - ku) > 0.9));
  hangLampen(plaats, lampen, gewelfhoogte);
}
