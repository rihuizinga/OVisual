import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { maakVastbeeld } from './vastbeeld';

const STAND = { plek: { x: 1, y: 2, z: 3 }, naar: { x: 1, y: 2, z: -5 } };
const zetBeweging = (minder: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: minder }));
afterEach(() => vi.unstubAllGlobals());

/** Elk beeld zet de gewone camera zichzelf eerst op nul. */
function maakCamera() {
  const camera = new THREE.PerspectiveCamera();
  const beeld = maakVastbeeld(camera);
  const stap = (sec: number) => {
    camera.position.set(0, 0, 0);
    camera.quaternion.set(0, 1, 0, 0);
    beeld.ververs(sec);
    return camera.position.x;
  };
  return { camera, beeld, stap };
}

test('glijdt naar de vaste plek, kijkt naar het punt en glijdt weer terug', () => {
  zetBeweging(false);
  const { camera, beeld, stap } = maakCamera();
  expect([stap(0.1), beeld.actief()]).toEqual([0, false]);
  beeld.zet(STAND);
  expect(stap(0.3)).toBeGreaterThan(0);
  expect(stap(0.1)).toBeLessThan(1);
  expect(stap(1)).toBe(1);
  expect(camera.getWorldDirection(new THREE.Vector3()).z).toBeCloseTo(-1);
  beeld.zet(null);
  expect(stap(0.2)).toBeLessThan(1);
  expect(stap(1)).toBe(0);
  expect(beeld.actief()).toBe(false);
});

test('bij minder beweging springt het beeld', () => {
  zetBeweging(true);
  const { beeld, stap } = maakCamera();
  beeld.zet(STAND);
  expect(stap(0.01)).toBe(1);
  beeld.zet(null);
  expect(stap(0.01)).toBe(0);
});

test('van de ene vaste plek naar de andere schuift het beeld rustig, en bij minder beweging meteen', () => {
  const zaal = { plek: { x: 3, y: 2, z: 3 }, naar: { x: -5, y: 2, z: 3 } };
  for (const minder of [false, true]) {
    zetBeweging(minder);
    const { camera, beeld, stap } = maakCamera();
    beeld.zet(STAND);
    stap(1);
    stap(1);
    beeld.zet(zaal);
    const even = stap(0.2);
    if (minder) expect(even).toBe(3);
    else expect(even > 1 && even < 2).toBe(true);
    expect(stap(1)).toBe(3);
    expect(camera.getWorldDirection(new THREE.Vector3()).x).toBeCloseTo(-1);
  }
});
