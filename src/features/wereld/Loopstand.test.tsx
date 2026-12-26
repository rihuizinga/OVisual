import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Loopstand } from './Loopstand';

afterEach(cleanup);

test('één tik blijft rennen, nog een tik loopt weer, en de camera komt met een tik achter je', () => {
  const wereld = { ren: vi.fn(), achterMij: vi.fn() };
  render(<Loopstand wereld={wereld} metKnoppen={false} />);
  const knop = screen.getByRole('button', { name: 'Rennen' });
  expect(knop.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(knop);
  expect(wereld.ren).toHaveBeenLastCalledWith(true);
  expect(knop.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(knop);
  expect(wereld.ren).toHaveBeenLastCalledWith(false);
  fireEvent.click(screen.getByRole('button', { name: 'Camera achter mij' }));
  expect(wereld.achterMij).toHaveBeenCalledOnce();
});
