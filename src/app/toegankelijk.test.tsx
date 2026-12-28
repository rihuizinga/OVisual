import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { afterAll, afterEach, expect, test, vi } from 'vitest';
import { zetVensters } from '@/lib/testvenster';
import type { Etappe, Halte, Reis } from '@/services/ov/types';
import { App } from './App';

// Vaste klok: vlak voor middernacht vertrekt de trein pas morgen, en dan staat dat terecht vooraan op de kaart.
vi.hoisted(() => vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-12-26T11:00:00Z') }));

const halte = (id: string, naam: string): Halte => ({ id, naam, toelichting: null, soorten: ['trein'] });
const stop = (naam: string, minuten: number, spoor: string) => {
  const tijd = new Date(Date.now() + minuten * 60_000).toISOString();
  return { halteId: naam, halte: naam, gepland: tijd, verwacht: tijd, spoor, spoorGewijzigd: false, plek: null };
};
const etappe: Etappe = {
  soort: 'trein', naam: 'Sprinter',
  lijn: null, pad: [], meters: null, ritnummer: '5100', vervoerder: 'NS', richting: 'Breda', vervalt: false, drukte: 'rustig',
  vertrek: stop('Delft', 10, '1'), aankomst: stop('Breda', 50, '3'),
  tussenstops: [stop('Rotterdam Centraal', 25, '8')], uitstapzijde: 'links',
};
const reis: Reis = {
  id: 'r1', haalbaar: true, melding: null, oorzaak: null, overstappen: 0, duurMinuten: 40, drukte: 'rustig', etappes: [etappe],
};

vi.mock('@/services/ov/ovService', () => ({
  ovService: {
    zoekHaltes: async (tekst: string) => [halte('dt', 'Delft'), halte('bd', 'Breda')].filter(({ naam }) => naam.toLowerCase() === tekst),
    planReis: async () => [reis],
    treinstatus: async () => null,
    looproute: async () => null,
    treinOpPerron: async () => null,
  },
}));

vi.mock('@/features/wereld', () => ({
  WereldScherm: ({ onTelefoon }: { onTelefoon: () => void }) => (
    <section aria-label="Wereld"><h1>Delft</h1><button type="button" onClick={onTelefoon}>Pak je telefoon</button></section>
  ),
}));
vi.mock('@/features/personage', () => ({ PersonageScherm: () => null }));

zetVensters();
afterEach(cleanup);
afterAll(() => void vi.useRealTimers());

/** Automatische regels vinden niet alles; contrast en bediening testen we in een echte browser. */
async function verwachtToegankelijk() {
  const uitslag = await axe.run(document.body, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(uitslag.violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([]);
}

async function kies(label: string, naam: string) {
  fireEvent.change(screen.getByRole('combobox', { name: label }), { target: { value: naam.toLowerCase() } });
  fireEvent.click(await screen.findByRole('option', { name: new RegExp(naam) }));
}

/** Het eerste scherm wordt apart geladen; wacht tot het er is. */
const opent = () => act(async () => render(<App />));

test('zoeken, reisadvies en reisdetails volgen de WCAG-regels', async () => {
  await opent();
  fireEvent.click(await screen.findByRole('button', { name: 'Pak je telefoon' }), { clientY: 300 });
  await verwachtToegankelijk();

  await kies('Van', 'Delft');
  await kies('Naar', 'Breda');
  fireEvent.click(screen.getByRole('button', { name: 'Zoek reis' }));
  const kaart = await screen.findByRole('button', { name: /^Vertrek/ });
  await verwachtToegankelijk();

  // Een andere plek dan de zoekknop, anders is het een dubbeltik.
  fireEvent.click(kaart, { clientY: 200 });
  await screen.findByRole('region', { name: 'Nu' });
  expect(document.activeElement?.textContent).toBe('Delft naar Breda');
  await verwachtToegankelijk();
});
