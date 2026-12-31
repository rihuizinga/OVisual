import { expect, test, vi } from 'vitest';
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FILMKLEUR } from './filmkleur';
import { maakGloed, maakTekenaar } from './tekenaar';

test('een felle spiegeling gloeit niet onbeperkt', () => {
  const { fragmentShader } = maakGloed().materialHighPassFilter;
  expect(fragmentShader).toContain('0.0, 3.0 )');
});

test('de wereld komt elk beeld op hetzelfde vel, dat met de gladde randen', () => {
  const tekenen = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const stappen = [tekenen, maakGloed(), new OutputPass(), new ShaderPass(FILMKLEUR)];
  expect(stappen.filter(({ needsSwap }) => needsSwap).length % 2).toBe(0);
});

test('een telefoon tekent rechtstreeks en bereidt de shaders voor hetzelfde canvas voor', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); disconnect = vi.fn(); });
  let teken = () => {};
  vi.stubGlobal('requestAnimationFrame', (stap: () => void) => { teken = stap; return 1; });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const renderer = {
      getPixelRatio: () => 1.5, shadowMap: {}, domElement: document.createElement('canvas'),
      setRenderTarget: vi.fn(), compileAsync: vi.fn(), render: vi.fn(),
    };
    const lus = maakTekenaar({
      renderer: renderer as unknown as THREE.WebGLRenderer, scene, camera, vooraf: vi.fn(), beweegt: () => false,
    });
    await lus.maakKlaar();
    expect(renderer.setRenderTarget).toHaveBeenNthCalledWith(1, null);
    lus.vraagBeeld();
    teken();
    expect(renderer.render).toHaveBeenCalledWith(scene, camera);
    lus.opruimen();
  } finally {
    vi.unstubAllGlobals();
  }
});
