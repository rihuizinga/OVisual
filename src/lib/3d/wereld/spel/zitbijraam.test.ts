import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakKijkgat } from '../../trein/kijkgat';
import type { Ruimte } from '../plaats/ruimte';
import { maakKijker } from './kijker';

/** Leest of de wanden van de trein nu een gat krijgen. */
function leesGat() {
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' } as unknown as THREE.WebGLProgramParametersWithUniforms;
  maakKijkgat(shader);
  return () => shader.uniforms.kijkAan!.value === 1;
}

test('zit je bij het raam, dan blijft de wand heel; ook al ben je zo ver van het gangpad als wie in de deur staat', () => {
  const gat = leesGat();
  const ruimte: Ruimte = { dicht: () => false, doorTrein: () => true };
  const kijker = maakKijker({ camera: new THREE.PerspectiveCamera(), belicht: () => {} }, () => ruimte, () => null);
  const stoel = { x: 1.1, y: 0, z: 0, hoek: 0, gang: { x: 0, y: 0, z: 0 } };
  kijker.ververs(0.05, stoel, { ...stoel, snelheid: 0, opRoute: false });
  expect(gat()).toBe(true);
  kijker.zit(stoel);
  kijker.ververs(0.05, stoel, null, { zit: true });
  expect(gat()).toBe(false);
});
