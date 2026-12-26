import { expect, test } from 'vitest';
import { cameraAfstand, EIGEN_OGEN_M, OPSTIJG_M, VERST_M, vlieghoogte, zoomMet } from './zoom';

test('uitzoomen gaat zonder sprongen van lopen naar vliegen en terug', () => {
  let [zoom, vorige] = [4, { hoogte: 0, afstand: 4 }];
  while (zoom < VERST_M) {
    zoom = zoomMet(zoom, 1.02);
    const nu = { hoogte: vlieghoogte(zoom), afstand: cameraAfstand(zoom) };
    expect(nu.hoogte - vorige.hoogte).toBeLessThan(zoom * 0.03 + 0.1);
    expect(nu.hoogte).toBeGreaterThanOrEqual(vorige.hoogte);
    expect(Math.abs(nu.afstand - vorige.afstand)).toBeLessThan(0.6);
    vorige = nu;
  }
  expect(vorige.hoogte).toBeGreaterThan(1300);
  expect(vorige.afstand).toBeLessThan(12);
});

test('op de grond vlieg je niet', () => {
  expect(vlieghoogte(OPSTIJG_M)).toBe(0);
});

test('heel dichtbij kijk je door je eigen ogen, en je komt er weer uit', () => {
  expect(zoomMet(EIGEN_OGEN_M * 1.05, 0.9)).toBe(0);
  expect(zoomMet(0, 1.1)).toBeGreaterThan(EIGEN_OGEN_M);
});
