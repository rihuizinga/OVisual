import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { metBinnenlicht } from '../../basis/binnenlicht';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { tekenvel } from '../../basis/tekenvel';
import { buis, draaivorm } from '../../basis/vormen';
import { licht } from '../../onderdelen/verven';
import { MOZAIEK_PX, tekenMozaiek } from './mozaiek';

/** Geschat van een foto: het mozaïek loopt tot ruim twee meter, daarboven is de zuil glad wit. */
const [VOET_R, MOZAIEK_M] = [0.44, 2.15];
const [KRAAG_R, SCHIJF_R] = [1.7, 2.15];
const WIT = { kleur: '#f3f1eb', ruw: 0.55 };
const WARMWIT = licht('#ffe9c6', 0.85);

/** Mozaïek rond de voet van alle zuilen, in één tekenopdracht. */
function mozaiek(plaats: Bouwplaats, plekken: readonly Punt[]) {
  const map = new THREE.CanvasTexture(tekenvel(...MOZAIEK_PX, tekenMozaiek));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const stof = metBinnenlicht(new THREE.MeshStandardMaterial({ map, roughness: 0.3 }), plaats.materialen.licht);
  const vorm = new THREE.CylinderGeometry(VOET_R, VOET_R, MOZAIEK_M, 28, 1, true).translate(0, MOZAIEK_M / 2, 0);
  const reeks = new THREE.InstancedMesh(vorm, stof, plekken.length);
  const matrix = new THREE.Matrix4();
  // Elke zuil een andere kant naar voren, zodat ze niet hetzelfde lijken.
  plekken.forEach(([v, u], i) => reeks.setMatrixAt(i, matrix.makeRotationY(i * 1.7).setPosition(v, 0, u)));
  reeks.castShadow = reeks.receiveShadow = true;
  plaats.los(reeks);
}

/** Ronde zuilen die als een paddenstoel uitlopen in een gloeiende schijf, met een lichtring rond de voet. */
export function bouwZuilen(plaats: Bouwplaats, plekken: readonly Punt[], hoogte: (v: number, u: number) => number) {
  mozaiek(plaats, plekken);
  for (const [v, u] of plekken) {
    const schijf = hoogte(v, u) - 0.12;
    const profiel = Array.from({ length: 12 }, (_, i): [number, number] => {
      const t = i / 11;
      return [VOET_R - 0.02 + (KRAAG_R - VOET_R) * t ** 3, MOZAIEK_M + (schijf - MOZAIEK_M) * t];
    });
    const [ring, y] = [VOET_R + 0.16, 0.036];
    plaats.lak(
      draaivorm(profiel, [v, 0, u], WIT, 28),
      buis(SCHIJF_R, 0.09, [v, schijf, u], WARMWIT, 40),
      draaivorm([[ring, y], [ring - 0.09, y]], [v, 0, u], WARMWIT, 28),
    );
    const r = VOET_R + 0.1;
    plaats.contact([[v - r, u - r], [v + r, u - r], [v + r, u + r], [v - r, u + r]], 0);
    plaats.hindernis(rechthoek(v - VOET_R, u - VOET_R, v + VOET_R, u + VOET_R), 0, 5);
  }
}
