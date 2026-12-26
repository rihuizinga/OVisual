import { expect, test } from 'vitest';
import { maakBaan } from './baan';

const baan = maakBaan({ punten: Array.from({ length: 101 }, (_, i) => [52 + i * 0.0002, 5] as [number, number]), stops: [10, 90] });

test('meet langs het spoor', () => {
  expect(baan.lengte).toBeCloseTo(0.02 * 111_200, 0);
  expect(baan.stops[1]! - baan.stops[0]!).toBeCloseTo(0.016 * 111_200, 0);
});

test('vindt een gemeten plek terug, maar niet als die ver van het spoor ligt', () => {
  expect(baan.zoek({ lat: 52.01, lng: 5.002 })).toBeCloseTo(0.01 * 111_320, -2);
  expect(baan.zoek({ lat: 52.01, lng: 5.1 })).toBeNull();
});

test('geeft een stuk spoor in meters rond een middelpunt', () => {
  const midden = baan.plek(1000);
  const { x, z, dz } = baan.stuk(500, 1500, midden).plekOp(1100);
  expect(x).toBeCloseTo(0);
  expect(z).toBeLessThan(-80);
  expect(dz).toBeCloseTo(-1);
});

test('een trein die nog moet komen, meet onder nul', () => {
  expect(baan.meet({ lat: 51.96, lng: 5 })).toBeCloseTo(-0.04 * 111_200, -2);
  expect(baan.meet({ lat: 51.999, lng: 5 })).toBeLessThan(-100);
  expect(baan.meet({ lat: 52.01, lng: 5 })).toBeCloseTo(0.01 * 111_200, -1);
  expect(baan.meet({ lat: 52.1, lng: 5 })).toBeNull();
});
