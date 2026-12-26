import { expect, test } from 'vitest';
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FILMKLEUR } from './filmkleur';
import { maakGloed } from './tekenaar';

test('een felle spiegeling gloeit niet onbeperkt', () => {
  const { fragmentShader } = maakGloed().materialHighPassFilter;
  expect(fragmentShader).toContain('0.0, 3.0 )');
});

test('de wereld komt elk beeld op hetzelfde vel, dat met de gladde randen', () => {
  const tekenen = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const stappen = [tekenen, maakGloed(), new OutputPass(), new ShaderPass(FILMKLEUR)];
  expect(stappen.filter(({ needsSwap }) => needsSwap).length % 2).toBe(0);
});
