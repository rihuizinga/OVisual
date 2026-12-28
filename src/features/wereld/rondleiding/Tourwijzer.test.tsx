import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Tourstand } from '@/lib/3d/wereld/rondleiding/maakRondleiding';
import { Tourwijzer } from './Tourwijzer';

const ONDERWEG: Tourstand = {
  naar: 'het Prinsenhof', nummer: 2, aantal: 5, bij: false, aanwijzing: { soort: 'rechts', tekst: 'Over 40 meter rechtsaf' },
};
let stand: Tourstand | null = null;
const wereld = { rondleiding: () => stand, stopRondleiding: vi.fn() };
const wacht = () => act(() => vi.advanceTimersByTime(200));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test('pas in een rondleiding zie je waar je heen moet; aangekomen praat je met de gids', () => {
  stand = null;
  render(<Tourwijzer wereld={wereld} houder={document.body} />);
  expect(screen.queryByRole('region')).toBeNull();
  stand = ONDERWEG;
  wacht();
  expect(screen.getByText('Over 40 meter rechtsaf')).toBeTruthy();
  expect(screen.getByText('Halte 2 van 5: het Prinsenhof')).toBeTruthy();
  stand = { ...ONDERWEG, bij: true, aanwijzing: null };
  wacht();
  expect(screen.getByText('Praat met de gids')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Stop rondleiding' }));
  expect(wereld.stopRondleiding).toHaveBeenCalledOnce();
});

test('een schermlezer hoort de bocht als je er bent, en niet elke tien meter opnieuw', () => {
  stand = ONDERWEG;
  render(<Tourwijzer wereld={wereld} houder={document.body} />);
  const hoor = () => screen.getByRole('status').textContent;
  const eerst = hoor();
  stand = { ...ONDERWEG, aanwijzing: { soort: 'rechts', tekst: 'Over 30 meter rechtsaf' } };
  wacht();
  expect(hoor()).toBe(eerst);
  stand = { ...ONDERWEG, aanwijzing: { soort: 'rechts', tekst: 'Zo meteen rechtsaf' } };
  wacht();
  expect(hoor()).toContain('Zo meteen rechtsaf');
});
