import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Incheckbericht, Inchecktteken } from './Incheckstand';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('je hoort en ziet het als je in- of uitcheckt, en daarna gaat het bericht weg', () => {
  const { rerender } = render(<Incheckbericht ingecheckt={false} />);
  const vak = screen.getByRole('status');
  expect(vak.textContent).toBe('');
  rerender(<Incheckbericht ingecheckt />);
  expect(vak.textContent).toBe('Je bent ingecheckt');
  act(() => void vi.advanceTimersByTime(4100));
  expect(vak.textContent).toBe('');
  rerender(<Incheckbericht ingecheckt={false} />);
  expect(vak.textContent).toBe('Je bent uitgecheckt');
});

test('kom je terug terwijl je al was ingecheckt, dan zie je alleen het teken', () => {
  render(<><Incheckbericht ingecheckt /><Inchecktteken ingecheckt /></>);
  expect(screen.getByRole('status').textContent).toBe('');
  expect(screen.getByText('Ingecheckt')).toBeTruthy();
});
