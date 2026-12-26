import { act, cleanup, render, screen } from '@testing-library/react';
import { Activity } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useNu } from './useNu';

beforeEach(() => vi.useFakeTimers({ now: 0 }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const Klok = () => <p>{useNu(30_000) / 1000} s</p>;
const toon = (zichtbaar: boolean) => <Activity mode={zichtbaar ? 'visible' : 'hidden'}><Klok /></Activity>;

test('loopt meteen weer gelijk als het scherm terugkomt', () => {
  const { rerender } = render(toon(true));
  rerender(toon(false));
  act(() => void vi.advanceTimersByTime(420_000));
  rerender(toon(true));
  act(() => void vi.advanceTimersByTime(1));
  expect(screen.getByText('420 s')).toBeTruthy();
});

test('loopt meteen weer gelijk als het tabblad in beeld komt', () => {
  render(<Klok />);
  vi.setSystemTime(60_000);
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
  expect(screen.getByText('60 s')).toBeTruthy();
});
