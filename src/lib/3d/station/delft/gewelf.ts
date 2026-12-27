import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { GEVEL_Y, HAL, HALDAK_Y } from './plan';
import { Oppervlak } from '../basis/oppervlak';
import { verf } from '../basis/vormen';
import { bouwDakraam, bouwGladGewelf } from './plafond/glad';
import { KAART, maakLatstof, maakLatten, maakVerPlafond, TUSSEN } from './plafond/latten';
import { binnenDakraam, cirkel, DAKRAAM, gewelfhoogte, KOLOMMEN, LOSSE_LATTEN_M, VAN_BUITEN_M } from './plafond/vorm';
import { hangLampen, lampplekken } from './zuilen/lampen';
import { bouwZuilen } from './zuilen/zuilen';

/** Zover staat de donkere rand boven het plafond naar binnen, als deel van de afstand tot het midden. */
const RAND_IN = 0.012;

/** Het plafond van de hal: latten met de oude kaart, glad wit gewelf eromheen, een rond dakraam, lampen en de zuilen. */
export function* bouwGewelf(plaats: Bouwplaats): Werk<void> {
  plaats.laag = 'boven';
  const stof = maakLatstof(plaats.materialen.licht);
  const [latten, ver] = [new THREE.Mesh(yield* maakLatten(), stof), new THREE.Mesh(maakVerPlafond(), stof)];
  latten.receiveShadow = ver.receiveShadow = true;
  plaats.bewegers.push({
    laag: 'boven', groep: latten, vanBuiten: LOSSE_LATTEN_M, ver: { groep: ver, tot: VAN_BUITEN_M }, ververs: () => {},
  });
  yield;
  bouwGladGewelf(plaats);
  bouwDakraam(plaats);
  // Boven de latten is het zwart.
  plaats.vlak('beton').vlak(HAL, HALDAK_Y - 0.15, [cirkel(DAKRAAM.v, DAKRAAM.u, DAKRAAM.rand - 0.1)], 0.04);
  // Langs de randen ook, anders zie je tussen de latten door de achterkant van de gevel.
  const midden = [0, 1].map((as) => HAL.reduce((som, punt) => som + punt[as]!, 0) / HAL.length);
  const rand = HAL.map(([v, u]): Punt => [v + (midden[0]! - v) * RAND_IN, u + (midden[1]! - u) * RAND_IN]);
  const donker = new Oppervlak();
  donker.wand([...rand, rand[0]!], GEVEL_Y, HALDAK_Y - 0.15);
  plaats.lak(verf(donker.bouw(), { kleur: '#08090a', ruw: 0.9 }));
  bouwZuilen(plaats, KOLOMMEN, gewelfhoogte, { kelk: false });
  const lampen = lampplekken(KAART.u + TUSSEN * 1.5, 17.2).filter(([v, u]) =>
    binnenDakraam(v, u) < -0.3 && KOLOMMEN.every(([kv, ku]) => Math.hypot(v - kv, u - ku) > 0.9));
  hangLampen(plaats, lampen, gewelfhoogte);
}
