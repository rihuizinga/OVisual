import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { gladheid, isZuinig, laatTekeningLos } from './zuinig';

const metVinger = (ja: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: ja }));
afterEach(() => vi.unstubAllGlobals());

test('een scherm dat je met je vinger bedient is zuinig, een computer niet', () => {
  metVinger(true);
  expect(isZuinig()).toBe(true);
  expect(gladheid()).toBe(2);
  metVinger(false);
  expect(isZuinig()).toBe(false);
  expect(gladheid()).toBe(4);
});

test('de tekening gaat pas weg als de grafische kaart hem heeft', () => {
  const doek = Object.assign(document.createElement('canvas'), { width: 64, height: 32 });
  const textuur = new THREE.CanvasTexture(doek);
  laatTekeningLos(textuur);
  expect(doek.width).toBe(64);
  textuur.onUpdate?.(textuur);
  expect([doek.width, doek.height]).toEqual([1, 1]);
});
