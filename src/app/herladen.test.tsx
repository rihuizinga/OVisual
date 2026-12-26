import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import { ovService } from '@/services/ov/ovService';
import type { Reis } from '@/services/ov/types';
import { App } from './App';

vi.mock('@/services/ov/ovService', () => ({
  ovService: { planReis: vi.fn(), treinstatus: async () => null, looproute: async () => null },
}));

const plan = vi.mocked(ovService.planReis);
const reisMetSpoor = (spoor: string): Reis =>
  maakReis([maakEtappe(maakStop('Delft', '10:10', { spoor }), maakStop('Breda', '11:10', { halteId: 'BD' }))]);
const halte = (id: string, naam: string) => ({ id, naam, toelichting: null, soorten: ['trein'] });

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-26T10:00:00Z'));
  localStorage.setItem('ovisual.recent', JSON.stringify([{ van: halte('DEL', 'Delft'), naar: halte('BD', 'Breda') }]));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

async function openReis() {
  plan.mockResolvedValue([reisMetSpoor('5')]);
  const app = render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Breda vanaf Delft' }));
  fireEvent.click(await screen.findByRole('button', { name: /^Vertrek/ }), { clientY: 200 });
  await screen.findByText('Vertrek van spoor 5');
  return app;
}

test('na herladen staat je reis er weer, met verse gegevens', async () => {
  (await openReis()).unmount();
  plan.mockResolvedValue([reisMetSpoor('7')]);
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Delft naar Breda' })).toBeTruthy();
  expect(await screen.findByText('Vertrek van spoor 7')).toBeTruthy();
});

test('zonder verbinding zie je de bewaarde reis, en van wanneer de tijden zijn', async () => {
  (await openReis()).unmount();
  vi.setSystemTime(new Date('2026-12-26T10:05:00Z'));
  plan.mockRejectedValue(new TypeError('Failed to fetch'));
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toContain('Dit zijn de tijden van 11:00.');
  expect(screen.getByText('Vertrek van spoor 5')).toBeTruthy();
});

test('zegt het eerlijk als de reis niet meer in de nieuwe gegevens zit', async () => {
  (await openReis()).unmount();
  plan.mockResolvedValue([]);
  render(<App />);
  expect((await screen.findByRole('alert')).textContent).toContain('geen nieuwe tijden voor deze reis');
});

test('twee snelle tikken op Terug gaan één scherm terug', async () => {
  await openReis();
  const terug = vi.spyOn(history, 'back');
  const knop = screen.getByRole('button', { name: 'Terug' });
  fireEvent.click(knop);
  fireEvent.click(knop);
  expect(terug).toHaveBeenCalledOnce();
});
