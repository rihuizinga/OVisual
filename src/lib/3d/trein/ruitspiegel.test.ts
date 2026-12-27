import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { maakRuitspiegel, moetOpnieuw, type Spiegelstand } from './ruitspiegel';

const hier = { langs: 40, opzij: 0, hoogte: 0.7 };

test('we kijken alleen opnieuw rond als de speler echt verderop is', () => {
  expect(moetOpnieuw(null, hier)).toBe(true);
  expect(moetOpnieuw(hier, { ...hier, langs: 41 })).toBe(false);
  expect(moetOpnieuw(hier, { ...hier, langs: 44 })).toBe(true);
});

test('boven in een dubbeldekker ziet de coupé er anders uit dan beneden', () => {
  expect(moetOpnieuw(hier, { ...hier, hoogte: 2.6 })).toBe(true);
});

test('buiten de tunnel houdt de ruit geen opnames vast, en in de volgende tunnel begint hij opnieuw', () => {
  const vrij = vi.spyOn(THREE.WebGLRenderTarget.prototype, 'dispose');
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem, shadowMap: { autoUpdate: true },
    getRenderTarget: () => null, setRenderTarget: vi.fn(), render: vi.fn(),
  };
  const spiegel = maakRuitspiegel(() => new THREE.Object3D());
  const doek = { renderer: renderer as unknown as THREE.WebGLRenderer, scene: new THREE.Object3D() };
  const rijd = (donker: number, beelden: number) => {
    const stand: Spiegelstand = { donker, lokaal: hier, naarWereld: () => ({ x: 0, y: 0, z: 0 }), as: [1, 0] };
    for (let i = 0; i < beelden; i++) spiegel.stap(0.1, doek, stand);
  };
  rijd(1, 30);
  expect(spiegel.uniforms.spiegel.value).not.toBeNull();
  expect(vrij).not.toHaveBeenCalled();
  rijd(0, 30);
  expect(spiegel.uniforms.spiegel.value).toBeNull();
  expect(vrij).toHaveBeenCalledTimes(2);
  rijd(1, 30);
  expect(spiegel.uniforms.spiegelkracht.value).toBe(1);
  expect(renderer.render).toHaveBeenCalledTimes(12);
});
