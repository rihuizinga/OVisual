import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { zetVensters } from '@/lib/testvenster';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { ovService } from '@/services/ov/ovService';
import type { Reis } from '@/services/ov/types';
import { App } from './App';

vi.mock('@/services/ov/ovService', () => ({
  ovService: { planReis: vi.fn(), treinstatus: async () => null, looproute: async () => null },
}));

vi.mock('@/features/wereld', () => ({
  WereldScherm: ({ onTelefoon }: { onTelefoon: () => void }) => (
    <section aria-label="Wereld"><h1>Delft</h1><button type="button" onClick={onTelefoon}>Pak je telefoon</button></section>
  ),
}));
vi.mock('@/features/personage', () => ({ PersonageScherm: () => null }));

zetVensters();
const plan = vi.mocked(ovService.planReis);
const reisMetSpoor = (spoor: string): Reis =>
  maakReis([maakEtappe(maakStop('Delft', '10:10', { spoor }), maakStop('Breda', '11:10', { halteId: 'BD' }))]);
const halte = (id: string, naam: string) => ({ id, naam, toelichting: null, soorten: ['trein'] });

/** Het eerste scherm wordt apart geladen; wacht tot het er is. */
const opent = () => act(async () => render(<App />));

const pakTelefoon = async () => void fireEvent.click(await screen.findByRole('button', { name: 'Pak je telefoon' }));

beforeEach(() => {
  history.replaceState(null, '');
  vi.setSystemTime(new Date('2026-12-26T10:00:00Z'));
  localStorage.setItem('ovisual.recent', JSON.stringify([{ van: halte('DEL', 'Delft'), naar: halte('BD', 'Breda') }]));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

async function openReis() {
  plan.mockResolvedValue([reisMetSpoor('5')]);
  const app = await opent();
  await pakTelefoon();
  fireEvent.click(screen.getByRole('button', { name: 'Breda vanaf Delft' }), { clientY: 100 });
  fireEvent.click(await screen.findByRole('button', { name: /^Vertrek/ }), { clientY: 200 });
  await screen.findByText('Vertrek van spoor 5');
  return app;
}

test('na herladen sta je in de wereld, en staat je reis nog op je telefoon, met verse gegevens', async () => {
  (await openReis()).unmount();
  plan.mockResolvedValue([reisMetSpoor('7')]);
  await opent();
  expect(screen.queryByRole('heading', { name: 'Delft naar Breda' })).toBeNull();
  await pakTelefoon();
  expect(screen.getByRole('heading', { name: 'Delft naar Breda' })).toBeTruthy();
  expect(await screen.findByText('Vertrek van spoor 7')).toBeTruthy();
});

test('zonder verbinding zie je de bewaarde reis, en van wanneer de tijden zijn', async () => {
  (await openReis()).unmount();
  vi.setSystemTime(new Date('2026-12-26T10:05:00Z'));
  plan.mockRejectedValue(new TypeError('Failed to fetch'));
  await opent();
  await pakTelefoon();
  expect((await screen.findByRole('alert')).textContent).toContain('Dit zijn de tijden van 11:00.');
  expect(screen.getByText('Vertrek van spoor 5')).toBeTruthy();
});

test('zegt het eerlijk als de reis niet meer in de nieuwe gegevens zit', async () => {
  (await openReis()).unmount();
  plan.mockResolvedValue([]);
  await opent();
  await pakTelefoon();
  expect((await screen.findByRole('alert')).textContent).toContain('geen nieuwe tijden voor deze reis');
});

test('twee snelle tikken op Terug gaan één scherm terug', async () => {
  await openReis();
  const terug = vi.spyOn(history, 'back').mockImplementation(() => undefined);
  const knop = screen.getByRole('button', { name: 'Terug' });
  fireEvent.click(knop);
  fireEvent.click(knop);
  expect(terug).toHaveBeenCalledOnce();
});

test('je telefoon wegstoppen brengt je in één keer terug in de wereld, en je reis blijft staan', async () => {
  await openReis();
  fireEvent.click(screen.getByRole('button', { name: 'Stop je telefoon weg' }), { clientY: 700 });
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Je telefoon' })).toBeNull());
  expect(screen.getByRole('region', { name: 'Wereld' })).toBeTruthy();
  await pakTelefoon();
  expect(await screen.findByText('Vertrek van spoor 5')).toBeTruthy();
});
