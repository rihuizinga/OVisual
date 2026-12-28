import { expect, test } from 'vitest';
import { GLAS_HOOG_M, STALLING_V, WANDEN } from './zijglas';

test('de glaswand is hoger dan een liftdeur, en lager dan de rand van de liftschacht erboven', () => {
  expect(GLAS_HOOG_M).toBeGreaterThan(2.1);
  expect(GLAS_HOOG_M).toBeLessThan(2.47);
});

test('de wanden sluiten in de hoeken op elkaar aan, en laten de deuren van de fietsenstalling vrij', () => {
  const [west, oost, noord, zuidwest, zuidoost] = WANDEN;
  expect(noord!.heel).toEqual([west!.op, oost!.op]);
  expect([noord!.op, zuidwest!.op]).toEqual(west!.heel);
  expect([zuidwest!.heel[0], zuidoost!.heel[1]]).toEqual([west!.op, oost!.op]);
  expect(zuidoost!.heel[0] - zuidwest!.heel[1]).toBeCloseTo(2 * STALLING_V);
});
