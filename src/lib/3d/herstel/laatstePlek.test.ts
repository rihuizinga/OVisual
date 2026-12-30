import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { bewaarPlek, neemLaatstePlek } from './laatstePlek';

const DELFT = { code: 'DT' } as Stationsgegevens;
const STAND = { x: 75, y: 0, z: -900, hoek: 1 };
const PLEK = { gegevens: DELFT, stand: STAND, kijk: { hoek: 1, helling: 0 }, zoom: 4, ingecheckt: false, verlaten: false };

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

test('sloot de telefoon de pagina af, dan weten we nog waar je was, maar één keer', () => {
  bewaarPlek(() => PLEK);
  vi.advanceTimersByTime(2500);
  expect(neemLaatstePlek(DELFT)).toEqual(PLEK);
  expect(neemLaatstePlek(DELFT)).toBeNull();
});

test('ging je zelf weg, is het lang geleden of open je een ander station, dan begin je gewoon', () => {
  bewaarPlek(() => PLEK)();
  expect(neemLaatstePlek(DELFT)).toBeNull();
  bewaarPlek(() => PLEK);
  vi.advanceTimersByTime(2500);
  expect(neemLaatstePlek({ code: 'RTD' } as Stationsgegevens)).toBeNull();
  vi.advanceTimersByTime(2500);
  expect(neemLaatstePlek(DELFT, Date.now() + 3_600_000)).toBeNull();
});
