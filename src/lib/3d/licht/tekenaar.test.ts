import { expect, test } from 'vitest';
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FILMKLEUR } from './filmkleur';
import { maakGloed, maakNabewerking } from './tekenaar';

test('een felle spiegeling gloeit niet onbeperkt', () => {
  const { fragmentShader } = maakGloed().materialHighPassFilter;
  expect(fragmentShader).toContain('0.0, 3.0 )');
});

test('de wereld komt elk beeld op hetzelfde vel, dat met de gladde randen', () => {
  const tekenen = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const stappen = [tekenen, maakGloed(), new OutputPass(), new ShaderPass(FILMKLEUR)];
  expect(stappen.filter(({ needsSwap }) => needsSwap).length % 2).toBe(0);
});

test('ook mobiel wordt de kleur maar eenmaal per beeld berekend, zonder gloed of extra randpixels', () => {
  const renderer = { getPixelRatio: () => 1.5, getSize: () => new THREE.Vector2(10, 10) } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const beeld = maakNabewerking({ renderer, scene, camera }, true);
  expect(beeld.passes).toHaveLength(3);
  expect(beeld.passes[1]).toBeInstanceOf(OutputPass);
  expect(beeld.readBuffer.samples).toBe(0);
  expect(beeld.writeBuffer.depthBuffer).toBe(false);
  expect(beeld.passes.filter(({ needsSwap }) => needsSwap).length % 2).toBe(0);
  for (const stap of beeld.passes) stap.dispose();
  beeld.dispose();
});
