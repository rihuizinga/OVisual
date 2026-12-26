import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Omkleden } from './Omkleden';

afterEach(cleanup);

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

test('komt het venster niet, dan loop je door en kun je het opnieuw proberen of wegtikken', () => {
  const wereld = { pauzeer: vi.fn(), kleedOm: vi.fn() };
  const venster = (_: () => void, onMislukt: () => void) => <button type="button" onClick={onMislukt}>Valt weg</button>;
  render(<Omkleden wereld={wereld} venster={venster} />);
  fireEvent.click(screen.getByRole('button', { name: 'Jouw personage' }));
  fireEvent.click(screen.getByRole('button', { name: 'Valt weg' }));
  expect(screen.getByRole('alert').textContent).toBe('Je personage aanpassen lukt nu niet.');
  expect(wereld.pauzeer).toHaveBeenLastCalledWith(false);
  expect(wereld.kleedOm).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw' }));
  expect(wereld.pauzeer).toHaveBeenLastCalledWith(true);
  fireEvent.click(screen.getByRole('button', { name: 'Valt weg' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sluiten' }));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Jouw personage' }));
});
