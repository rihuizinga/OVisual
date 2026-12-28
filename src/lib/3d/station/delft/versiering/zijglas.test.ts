import { expect, test } from 'vitest';
import { GLAS_HOOG_M } from './zijglas';

test('de glaswand is hoger dan een liftdeur, en lager dan de rand van de liftschacht erboven', () => {
  expect(GLAS_HOOG_M).toBeGreaterThan(2.1);
  expect(GLAS_HOOG_M).toBeLessThan(2.47);
});
