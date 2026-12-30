import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import type { Laadnieuws } from '@/lib/3d/wereld/laden/klaarzetter';
import { zoekStartplek } from '@/lib/3d/wereld/waar/startplekken';
import { BEGINBEELD, Laadscherm, NIETS_KLAAR } from './Laadscherm';
import { laterZin } from './laadtekst';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const haltes = () => screen.getAllByRole('listitem').map((halte) => `${halte.textContent} ${halte.dataset.stand}`);

test('een vinkje komt er pas als dat deel er echt staat', () => {
  const { rerender } = render(<Laadscherm naam="Delft" plek={null} beeld={BEGINBEELD} />);
  expect(haltes()).toEqual(['Het station, bezig nu', 'De straten straks', 'De huizen straks', 'De mensen straks', 'Bijna klaar straks']);
  expect(screen.getByRole('status').textContent).toBe('Delft wordt klaargezet.');
  const nieuws: Laadnieuws = { klaar: ['mensen'], later: ['huizen'], vast: false };
  rerender(<Laadscherm naam="Delft" plek={null} beeld={{ stand: 'bouwen', nieuws, toch: vi.fn() }} />);
  expect(haltes()).toEqual([
    'Het station, klaar af', 'De straten, bezig nu', 'De huizen, komt later over', 'De mensen, klaar af', 'Bijna klaar straks',
  ]);
  expect(screen.getByRole('status').textContent).toBe('De mensen staan klaar');
});

test('komen de straten niet, dan kun je het opnieuw proberen of toch beginnen', () => {
  const [toch, opnieuw] = [vi.fn(), vi.fn()];
  render(<Laadscherm naam="Delft" plek={null} beeld={{ stand: 'bouwen', nieuws: { ...NIETS_KLAAR, vast: true }, toch, opnieuw }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Toch beginnen' }));
  expect(opnieuw).toHaveBeenCalledOnce();
  expect(toch).toHaveBeenCalledOnce();
});

test('staat alles klaar, dan vervaagt het scherm en is het daarna echt weg', () => {
  vi.useFakeTimers();
  const { container } = render(<Laadscherm naam="Delft" plek={null} beeld={{ stand: 'open', nieuws: NIETS_KLAAR }} />);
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

test('je ziet op de kaart waar je heen gaat, en bij welke stad een gebouw hoort', () => {
  const { container } = render(<Laadscherm naam="Oude Kerk" plek={zoekStartplek('DT:Oude Kerk')} beeld={BEGINBEELD} />);
  expect(screen.getByText('Oude Kerk')).toBeTruthy();
  expect(screen.getByText('Delft')).toBeTruthy();
  expect(container.querySelectorAll('img').length).toBeGreaterThan(3);
});

test('de kaart komt pas in beeld als alle stukken er zijn, en wacht niet eeuwig op een stuk dat niet komt', () => {
  const { container } = render(<Laadscherm naam="Oude Kerk" plek={zoekStartplek('DT:Oude Kerk')} beeld={BEGINBEELD} />);
  const stukken = () => [...container.querySelectorAll('img')];
  const kaart = stukken()[0]!.parentElement!.parentElement!;
  stukken().slice(1).forEach((stuk) => fireEvent.load(stuk));
  expect(kaart.dataset.er).toBeUndefined();
  fireEvent.error(stukken()[0]!);
  expect(kaart.dataset.er).toBeUndefined();
  fireEvent.error(stukken()[0]!);
  expect(kaart.dataset.er).toBeDefined();
});
