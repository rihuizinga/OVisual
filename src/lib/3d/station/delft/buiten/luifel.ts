import * as THREE from 'three';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { buis, doos, draaivorm } from '../../basis/vormen';
import { DONKERSTAAL, licht } from '../../onderdelen/verven';

/** Groene glazen luifel voor de draaideuren. Dat hij er is, komt van een foto van de eigenaar; de maten zijn geschat. */
export const LUIFEL = { v: [23.5, 29.3], u: [-15.2, 8.2], y: 5.3 } as const;
const [VAK_V, VAK_U] = [1.45, 1.56];
/** Palen buiten de looplijnen van de deuren, ook schuin van de ene naar de andere deur. */
const PALEN_U = [-14.6, 1.9, 7.7];
const BOLDER = [[0.2, 0], [0.33, 0.12], [0.38, 0.3], [0.33, 0.48], [0.18, 0.6], [0, 0.63]] as const;
const BOLDERS_U = [-13, -9.6, -6.2, -2, 6, 10];

export function bouwLuifel(plaats: Bouwplaats) {
  const { v: [v0, v1], u: [u0, u1], y } = LUIFEL;
  const [breed, lang, mv, mu] = [v1 - v0, u1 - u0, (v0 + v1) / 2, (u0 + u1) / 2];
  const glas = new THREE.Mesh(new THREE.BoxGeometry(breed, 0.05, lang), new THREE.MeshStandardMaterial({
    color: '#7fb8a0', roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.62, emissive: '#2f6b55', emissiveIntensity: 0.25,
  }));
  glas.position.set(mv, y, mu);
  glas.castShadow = false;
  plaats.los(glas);
  // De balken bestaan uit korte stukken: een open raster van dunne balken is voor de camera en het geluid geen dak.
  for (let u = u0; u <= u1 + 0.01; u += VAK_U) {
    for (let v = v0; v <= v1 + 0.01; v += VAK_V) {
      if (u < u1 - 0.01) plaats.lak(doos([0.07, 0.16, VAK_U], [v, y - 0.1, u + VAK_U / 2], DONKERSTAAL));
      if (v < v1 - 0.01) plaats.lak(doos([VAK_V, 0.12, 0.06], [v + VAK_V / 2, y - 0.09, u], DONKERSTAAL));
    }
    for (const v of [v0 + VAK_V * 1.5, v0 + VAK_V * 3.5]) plaats.lak(doos([0.12, 0.04, 0.12], [v, y - 0.17, u], licht('#ffe6bd', 1.4)));
  }
  for (const u of PALEN_U) {
    plaats.lak(buis(0.1, y - 0.1, [v1 - 0.5, 0, u], DONKERSTAAL, 10));
    plaats.hindernis(rechthoek(v1 - 0.62, u - 0.12, v1 - 0.38, u + 0.12), 0, y);
  }
  for (const u of BOLDERS_U) {
    plaats.lak(draaivorm(BOLDER, [30.3, 0, u], { kleur: '#a8a49b', ruw: 0.9 }, 14));
    plaats.hindernis(rechthoek(29.95, u - 0.35, 30.65, u + 0.35), 0, 0.63);
  }
}
