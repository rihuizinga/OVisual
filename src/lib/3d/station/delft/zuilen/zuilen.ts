import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { maakScherfstof, SCHERF_M } from '../../basis/scherven';
import { buis, draaivorm } from '../../basis/vormen';
import { licht, STAAL } from '../../onderdelen/verven';

/** Geschat van foto's: een stalen plint, mozaïek tot ongeveer driekwart, en daarboven glad wit tot in het gewelf. */
const [PLINT_M, MOZAIEK_M] = [0.15, 3.75];
/** Een heel aantal scherven rondom, zodat het mozaïek achter de zuil aansluit. */
const RONDOM = 37;
const VOET_R = (RONDOM * SCHERF_M) / (2 * Math.PI);
const [KRAAG_R, SCHIJF_R] = [1.7, 2.15];
const WIT = { kleur: '#f3f1eb', ruw: 0.55 };
const WARMWIT = licht('#ffe9c6', 0.85);

/** Mozaïek rond de voet van alle zuilen, in één tekenopdracht. */
function mozaiek(plaats: Bouwplaats, plekken: readonly Punt[]) {
  const stof = maakScherfstof(plaats.materialen.licht, RONDOM);
  stof.vertexColors = false;
  const vorm = new THREE.CylinderGeometry(VOET_R, VOET_R, MOZAIEK_M, 28, 1, true).translate(0, MOZAIEK_M / 2, 0);
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * RONDOM * SCHERF_M, uv.getY(i) * MOZAIEK_M);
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
      buis(VOET_R + 0.02, PLINT_M, [v, 0.02, u], STAAL, 28),
      draaivorm(profiel, [v, 0, u], WIT, 28),
      buis(SCHIJF_R, 0.09, [v, schijf, u], WARMWIT, 40),
      draaivorm([[ring, y], [ring - 0.09, y]], [v, 0, u], WARMWIT, 28),
    );
    const r = VOET_R + 0.1;
    plaats.contact([[v - r, u - r], [v + r, u - r], [v + r, u + r], [v - r, u + r]], 0);
    plaats.hindernis(rechthoek(v - VOET_R, u - VOET_R, v + VOET_R, u + VOET_R), 0, 5);
  }
}
