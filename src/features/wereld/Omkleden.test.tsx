import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { Omkleden } from './Omkleden';

test('de wereld wacht terwijl je je omkleedt, en daarna heb je je nieuwe kleren aan', () => {
  const wereld = { pauzeer: vi.fn(), kleedOm: vi.fn() };
  render(<Omkleden wereld={wereld} venster={(klaar) => <button type="button" onClick={klaar}>Klaar</button>} />);
  fireEvent.click(screen.getByRole('button', { name: 'Jouw personage' }));
  expect(wereld.pauzeer).toHaveBeenLastCalledWith(true);
  expect(wereld.kleedOm).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Klaar' }));
  expect(wereld.pauzeer).toHaveBeenLastCalledWith(false);
  expect(wereld.kleedOm).toHaveBeenCalledOnce();
  expect(screen.queryByRole('button', { name: 'Klaar' })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Jouw personage' }));
});
