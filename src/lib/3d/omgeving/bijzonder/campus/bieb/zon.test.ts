import { expect, test } from 'vitest';
import type { Weer } from '@/services/ov/types';
import { HOEK } from '../maten';
import { picknickweer } from './zon';

test('alleen picknick bij zon boven de horizon, weinig wolken en droog weer', () => {
  const dag = Date.UTC(2026, 5, 21, 12);
  const nacht = Date.UTC(2026, 5, 21, 0);
  const helder: Weer = { neerslag: 'geen', sterkte: 0, mist: false, bewolking: 0.1, omschrijving: 'helder', temperatuur: 20, wind: 2 };
  expect(picknickweer(dag, HOEK, helder)).toBe(true);
  expect(picknickweer(nacht, HOEK, helder)).toBe(false);
  expect(picknickweer(dag, HOEK, null)).toBe(false);
  expect(picknickweer(dag, HOEK, { ...helder, bewolking: 0.5 })).toBe(false);
  expect(picknickweer(dag, HOEK, { ...helder, mist: true })).toBe(false);
  expect(picknickweer(dag, HOEK, { ...helder, neerslag: 'regen', sterkte: 0.3 })).toBe(false);
  expect(picknickweer(dag, HOEK, { ...helder, neerslag: 'sneeuw', sterkte: 1 })).toBe(false);
});
