import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { App } from './App';

/** De schermen worden pas geladen als je ze opent. */
const RUIM = { timeout: 10_000 };
const leven = vi.hoisted(() => ({ weg: 0 }));

vi.mock('@/features/wereld', async () => {
  const { useEffect } = await import('react');
  const WereldScherm = ({ onVliegen }: { onVliegen: () => void }) => {
    useEffect(() => () => void leven.weg++, []);
    return <button type="button" data-testid="wereld" onClick={onVliegen}>Vlieg</button>;
  };
  return { WereldScherm };
});
vi.mock('@/features/vliegen', () => ({
  VliegenScherm: ({ onTerug }: { onTerug: () => void }) => <button type="button" onClick={onTerug}>Terug naar de wereld</button>,
}));
vi.mock('@/features/personage', () => ({ PersonageScherm: () => null }));

/** Wacht ook tot het scherm achter de knop geladen is. */
let x = 0;
// Steeds op een andere plek, anders telt het als dubbeltik.
const klik = (knop: HTMLElement) => act(async () => void fireEvent.click(knop, { clientX: (x += 100) }));

test('ga je van de wereld naar de vliegkaart, dan blijft er niets van de wereld over', async () => {
  render(<App />);
  await klik(screen.getByRole('button', { name: /Stap in de wereld/ }));
  await klik(await screen.findByTestId('wereld', {}, RUIM));
  const terug = await screen.findByRole('button', { name: 'Terug naar de wereld' }, RUIM);
  // Verborgen bewaren hield de hele oude wereld vast in het geheugen.
  expect(screen.queryByTestId('wereld')).toBeNull();
  expect(leven.weg).toBe(1);
  await klik(terug);
  expect(await screen.findByTestId('wereld', {}, RUIM)).toBeTruthy();
}, 30_000);
