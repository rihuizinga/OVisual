import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { lichtProfiel, isZuinig, laatTekeningLos, meldKrap, scherpst } from './zuinig';

const metVinger = (ja: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: ja }));
afterEach(() => vi.unstubAllGlobals());

test('een scherm dat je met je vinger bedient is zuinig, een computer niet', () => {
  metVinger(true);
  expect(isZuinig()).toBe(true);
  expect(lichtProfiel()).toBe(true);
  expect(scherpst()).toBe(1.5);
  metVinger(false);
  expect(isZuinig()).toBe(false);
  expect(lichtProfiel()).toBe(false);
});

test('de tekening gaat pas weg als de grafische kaart hem heeft', () => {
  const doek = Object.assign(document.createElement('canvas'), { width: 64, height: 32 });
  const textuur = new THREE.CanvasTexture(doek);
  laatTekeningLos(textuur);
  expect(doek.width).toBe(64);
  textuur.onUpdate?.(textuur);
  expect([doek.width, doek.height]).toEqual([1, 1]);
});

test('viel de pagina een keer weg, dan blijft het beeld ook de volgende keren lichter', async () => {
  localStorage.clear();
  expect(scherpst()).toBe(2);
  meldKrap();
  expect(scherpst()).toBe(1.25);
  vi.resetModules();
  const opnieuw = await import('./zuinig');
  expect(opnieuw.scherpst()).toBe(1.25);
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 15 * 86_400_000);
  expect(opnieuw.scherpst()).toBe(2);
  vi.restoreAllMocks();
});
