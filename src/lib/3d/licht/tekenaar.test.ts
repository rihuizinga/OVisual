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

test('alleen de gloed gebruikt op mobiel een kwart van de beeldpunten', () => {
  const groot = maakGloed(false), klein = maakGloed(true);
  for (const stap of [groot, klein]) stap.setSize(1200, 800);
  expect(klein.renderTargetBright.width).toBe(groot.renderTargetBright.width / 2);
  expect(klein.renderTargetBright.height).toBe(groot.renderTargetBright.height / 2);
  groot.dispose();
  klein.dispose();
});
