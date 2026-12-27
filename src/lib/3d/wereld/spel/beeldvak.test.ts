import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { houdMidden, zichtbaarHoog } from './beeldvak';

/** Een telefoon van 393 breed: 764 punten tot aan de balk, en het beeld loopt door tot 852. */
function maakPagina(kaderhoog: number, beeldhoog: number) {
  const [kader, canvas] = [document.createElement('section'), document.createElement('canvas')];
  kader.dataset.kader = '';
  kader.append(canvas);
  Object.defineProperty(kader, 'clientHeight', { value: kaderhoog });
  Object.defineProperties(canvas, { clientWidth: { value: 393 }, clientHeight: { value: beeldhoog } });
  canvas.getBoundingClientRect = () => ({ height: beeldhoog }) as DOMRect;
  let meet = () => {};
  vi.stubGlobal('ResizeObserver', class {
    constructor(doe: () => void) {
      meet = doe;
    }
    observe() {}
    disconnect() {}
  });
  return { canvas, meet: () => meet() };
}
afterEach(() => vi.unstubAllGlobals());

test('loopt het beeld door onder de balk, dan blijft alles daarboven precies op zijn plek', () => {
  const { canvas, meet } = maakPagina(764, 852);
  const [camera, gewoon] = [new THREE.PerspectiveCamera(60, 393 / 764), new THREE.PerspectiveCamera(60, 393 / 764)];
  houdMidden(canvas, camera, () => {});
  meet();
  const pixel = (van: THREE.Camera, hoog: number) => {
    const { x, y } = new THREE.Vector3(1, -2, -9).project(van);
    return [((x + 1) / 2) * 393, ((1 - y) / 2) * hoog];
  };
  const [hier, daar] = [pixel(camera, 852), pixel(gewoon, 764)];
  expect(hier[0]).toBeCloseTo(daar[0]!, 3);
  expect(hier[1]).toBeCloseTo(daar[1]!, 3);
});

test('zonder kader telt het hele beeld', () => {
  const canvas = document.createElement('canvas');
  canvas.getBoundingClientRect = () => ({ height: 600 }) as DOMRect;
  expect(zichtbaarHoog(canvas)).toBe(600);
});
