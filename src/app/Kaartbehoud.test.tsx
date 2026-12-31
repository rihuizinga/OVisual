import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './App';

const wijs = vi.fn();
vi.mock('./dubbeltik', () => ({ useDubbeltik: () => () => false }));
vi.mock('@/features/wereld', () => ({
  WereldScherm: ({ onVliegen, kaartOpen, briefje }: {
    onVliegen: () => void; kaartOpen: boolean; briefje: Record<string, unknown>;
  }) => {
    briefje.actief = { plek: () => ({ gegevens: { code: 'DT' } }), wijsWeg: wijs };
    return <button type="button" data-stil={kaartOpen} onClick={() => onVliegen()}>Open de kaart</button>;
  },
}));
vi.mock('@/features/personage', () => ({ PersonageScherm: () => null }));
vi.mock('@/features/vliegen', () => ({
  VliegenScherm: ({ onTerug, onWijs }: { onTerug: () => void; onWijs: (doel: { naam: string }) => void }) =>
    <section><input aria-label="Zoek" /><button onClick={onTerug}>Sluit kaart</button>
      <button onClick={() => onWijs({ naam: 'Westplantsoen' })}>Route</button></section>,
}));

afterEach(cleanup);

test('kaart en wereld blijven dezelfde bij sluiten en opnieuw openen, ook bij routekeuze', async () => {
  await act(async () => { render(<App />); });
  const wereld = await screen.findByText('Open de kaart');
  await act(async () => void fireEvent.click(wereld));
  const kaart = await screen.findByLabelText('Zoek', {}, { timeout: 10000 });
  expect(wereld.isConnected).toBe(true);
  expect(wereld.dataset.stil).toBe('true');
  fireEvent.click(screen.getByText('Sluit kaart'));
  await waitFor(() => expect(wereld.dataset.stil).toBe('false'));
  expect(kaart.isConnected).toBe(true);
  await act(async () => void fireEvent.click(wereld));
  expect(screen.getByLabelText('Zoek')).toBe(kaart);
  fireEvent.click(screen.getByText('Route'));
  await waitFor(() => expect(wereld.dataset.stil).toBe('false'));
  expect(wijs).toHaveBeenCalledWith({ naam: 'Westplantsoen' });
  expect(screen.getByText('Open de kaart')).toBe(wereld);
}, 30000);
