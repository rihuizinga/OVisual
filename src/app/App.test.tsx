import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { zetVensters } from '@/lib/testvenster';
import { App } from './App';
import { Telefoon } from './Telefoon';

const stuk = vi.hoisted(() => ({ aan: false }));
vi.mock('@/features/wereld', () => ({
  WereldScherm: ({ station, onTelefoon }: { station: { naam: string }; onTelefoon: () => void }) => {
    if (stuk.aan) throw new Error('kapot');
    return <button type="button" onClick={onTelefoon}>Pak je telefoon in {station.naam}</button>;
  },
}));
vi.mock('@/features/personage', () => ({ PersonageScherm: () => null }));

zetVensters();
afterEach(() => {
  cleanup();
  stuk.aan = false;
  vi.restoreAllMocks();
});

/** Het eerste scherm wordt apart geladen; wacht tot het er is. */
const opent = () => act(async () => render(<App />));

test('de app opent meteen in de wereld, zonder menu; de reisplanner zit op je telefoon', async () => {
  await opent();
  const pak = await screen.findByRole('button', { name: 'Pak je telefoon in Delft' });
  expect(screen.queryByRole('button', { name: 'Zoek reis' })).toBeNull();
  fireEvent.click(pak);
  expect(screen.getByRole('dialog', { name: 'Je telefoon' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'OVisual' })).toBe(document.activeElement);
  expect(screen.getByRole('button', { name: 'Zoek reis' })).toBeTruthy();
});

test('komt de wereld niet, dan kun je nog steeds een reis plannen', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  stuk.aan = true;
  await opent();
  await screen.findByText('Er ging iets mis in dit scherm.');
  fireEvent.click(screen.getAllByRole('button', { name: 'Pak je telefoon' })[0]!);
  expect(screen.getByRole('button', { name: 'Zoek reis' })).toBeTruthy();
});

test('pak je de telefoon tijdens het laden, dan sta je daarna op de nieuwe telefoonknop', async () => {
  const knoppen = <button type="button" data-telefoonknop="">Nieuwe knop</button>;
  const { rerender } = render(<>{knoppen}<Telefoon onTerug={vi.fn()} onWeg={vi.fn()}>Reis</Telefoon></>);
  act(() => (document.activeElement as HTMLElement).blur());
  const knop = screen.getByRole('button', { name: 'Nieuwe knop' });
  rerender(<>{knoppen}</>);
  expect(document.activeElement).toBe(knop);
});
