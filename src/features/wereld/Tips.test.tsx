import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { TIP_MS, Tips } from './Tips';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const VLIEG = 'Zoom uit om te vliegen';

test('na de landing lees je eerst hoe je weer vliegt, en daarna hoe je rent', () => {
  const { rerender } = render(<Tips wacht metKnoppen={false} />);
  act(() => vi.advanceTimersByTime(TIP_MS * 2));
  expect(screen.queryByText(VLIEG)).toBeNull();
  rerender(<Tips wacht={false} metKnoppen={false} />);
  expect(screen.getByText(VLIEG)).toBeTruthy();
  act(() => vi.advanceTimersByTime(TIP_MS));
  expect(screen.queryByText(VLIEG)).toBeNull();
  expect(screen.getByText(/schuif om te rennen/)).toBeTruthy();
});

test('met de loopknoppen aan lees je alleen hoe je vliegt', () => {
  const { container } = render(<Tips wacht={false} metKnoppen />);
  expect(screen.getByText(VLIEG)).toBeTruthy();
  act(() => vi.advanceTimersByTime(TIP_MS));
  expect(container.textContent).toBe('');
});
