import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Laadnieuws } from '@/lib/3d/wereld/laden/klaarzetter';
import { BEGINBEELD, Laadscherm, NIETS_KLAAR } from './Laadscherm';
import { laterZin } from './laadtekst';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const haltes = () => screen.getAllByRole('listitem').map((halte) => `${halte.textContent} ${halte.dataset.stand}`);

test('een vinkje komt er pas als dat deel er echt staat', () => {
  const { rerender } = render(<Laadscherm naam="Delft" beeld={BEGINBEELD} />);
  expect(haltes()).toEqual(['Het station nu', 'De straten straks', 'De huizen straks', 'De mensen straks', 'Bijna klaar straks']);
  expect(screen.getByRole('status').textContent).toBe('Delft wordt klaargezet.');
  const nieuws: Laadnieuws = { klaar: ['mensen'], later: ['huizen'], vast: false };
  rerender(<Laadscherm naam="Delft" beeld={{ stand: 'bouwen', nieuws, toch: vi.fn() }} />);
  expect(haltes()).toEqual([
    'Het station, klaar af', 'De straten nu', 'De huizenkomt later over', 'De mensen, klaar af', 'Bijna klaar straks',
  ]);
  expect(screen.getByRole('status').textContent).toBe('De mensen staan klaar');
});

test('komen de straten niet, dan kun je het opnieuw proberen of toch beginnen', () => {
  const [toch, opnieuw] = [vi.fn(), vi.fn()];
  render(<Laadscherm naam="Delft" beeld={{ stand: 'bouwen', nieuws: { ...NIETS_KLAAR, vast: true }, toch, opnieuw }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Toch beginnen' }));
  expect(opnieuw).toHaveBeenCalledOnce();
  expect(toch).toHaveBeenCalledOnce();
});

test('staat alles klaar, dan vervaagt het scherm en is het daarna echt weg', () => {
  vi.useFakeTimers();
  const { container } = render(<Laadscherm naam="Delft" beeld={{ stand: 'open', nieuws: NIETS_KLAAR }} />);
  expect(container.querySelector('[data-open]')).toBeTruthy();
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.queryByRole('list')).toBeNull();
  expect(screen.getByRole('status').textContent).toBe('Je bent er: Delft.');
});

test('wat er nog niet is, staat in één zin', () => {
  expect(laterZin({ later: [] })).toBe('');
  expect(laterZin({ later: ['weer'] })).toBe('Het weer laat op zich wachten. Je kunt alvast rondlopen.');
  expect(laterZin({ later: ['huizen', 'mensen', 'weer'] })).toMatch(/^De huizen, de vertrektijden en het weer laten op zich wachten/);
});
