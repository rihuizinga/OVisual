import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakUitvalteller, wachtOpAdem } from './uitval';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('drie keer komt de wereld vanzelf terug; daarna kiest de reiziger zelf', () => {
  const mag = maakUitvalteller();
  expect([0, 1000, 2000, 3000].map(mag)).toEqual([true, true, true, false]);
  // Ging het daarna lang goed, dan telt het oude niet meer.
  expect(mag(10 * 60_000)).toBe(true);
});

test('op de achtergrond wachten we tot de pagina weer in beeld is', () => {
  const [begin, verborgen] = [vi.fn(), vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)];
  wachtOpAdem(begin);
  vi.advanceTimersByTime(60_000);
  expect(begin).not.toHaveBeenCalled();
  verborgen.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(1000);
  expect(begin).toHaveBeenCalledTimes(1);
});

test('ga je weg, dan wordt er niets meer gebouwd', () => {
  const begin = vi.fn();
  wachtOpAdem(begin)();
  vi.advanceTimersByTime(5000);
  expect(begin).not.toHaveBeenCalled();
});
