import { afterEach, expect, test, vi } from 'vitest';
import { afgeslotenNa, isAfgesloten, meldOpen } from './afgesloten';

let stop: (() => void) | undefined;
afterEach(() => {
  stop?.();
  vi.restoreAllMocks();
});

test('sluit de telefoon de pagina af terwijl je rondloopt, dan weten we dat de volgende keer', () => {
  expect(isAfgesloten()).toBe(false);
  stop = meldOpen();
  expect(isAfgesloten()).toBe(true);
});

test('ga je zelf weg, dan is er niets misgegaan', () => {
  stop = meldOpen();
  window.dispatchEvent(new Event('pagehide'));
  expect(isAfgesloten()).toBe(false);
  window.dispatchEvent(new Event('pageshow'));
  expect(isAfgesloten()).toBe(true);
  stop();
  expect(isAfgesloten()).toBe(false);
});

test('op de achtergrond mag de telefoon de pagina gewoon opruimen', () => {
  stop = meldOpen();
  const verborgen = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(isAfgesloten()).toBe(false);
  verborgen.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(isAfgesloten()).toBe(true);
});

test('het briefje zegt ook hoe lang je er al was', () => {
  vi.useFakeTimers();
  stop = meldOpen();
  vi.advanceTimersByTime(95_000);
  expect(afgeslotenNa()).toBe(90);
  vi.useRealTimers();
});
