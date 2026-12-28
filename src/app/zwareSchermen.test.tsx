import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';

/** De schermen worden pas geladen als je ze opent. */
const RUIM = { timeout: 10_000 };
const leven = vi.hoisted(() => ({ weg: 0, briefjes: [] as { plek: unknown }[], begin: [] as unknown[] }));

vi.mock('@/features/wereld', async () => {
  const { useEffect } = await import('react');
  const WereldScherm = ({ onVliegen, briefje, begin }: { onVliegen: () => void; briefje: { plek: unknown }; begin?: unknown }) => {
    useEffect(() => {
      leven.briefjes.push(briefje);
      leven.begin.push(begin);
      return () => void leven.weg++;
    }, [briefje, begin]);
    return <button type="button" data-testid="wereld" onClick={onVliegen}>Vlieg</button>;
  };
  return { WereldScherm };
});
vi.mock('@/features/vliegen', () => ({
  VliegenScherm: ({ onTerug, onBegin }: { onTerug: () => void; onBegin: (plek: object) => void }) => (
    <>
      <button type="button" onClick={onTerug}>Terug naar de wereld</button>
      <button type="button" onClick={() => onBegin({ id: 'RTD', station: { id: 'RTD', naam: 'Rotterdam Centraal' } })}>Begin hier</button>
    </>
  ),
}));
vi.mock('@/features/personage', () => ({ PersonageScherm: () => null }));

beforeEach(() => {
  cleanup();
  history.replaceState(null, '');
  Object.assign(leven, { weg: 0, briefjes: [], begin: [] });
});

/** Wacht ook tot het scherm achter de knop geladen is. */
let x = 0;
// Steeds op een andere plek, anders telt het als dubbeltik.
const klik = (knop: HTMLElement) => act(async () => void fireEvent.click(knop, { clientX: (x += 100) }));

/** Het eerste scherm wordt apart geladen; wacht tot het er is. */
const opent = () => act(async () => render(<App />));

test('ga je van de wereld naar de vliegkaart, dan blijft er niets van de wereld over', async () => {
  await opent();
  await klik(await screen.findByTestId('wereld', {}, RUIM));
  const terug = await screen.findByRole('button', { name: 'Terug naar de wereld' }, RUIM);
  // Verborgen bewaren hield de hele oude wereld vast in het geheugen.
  expect(screen.queryByTestId('wereld')).toBeNull();
  expect(leven.weg).toBe(1);
  await klik(terug);
  expect(await screen.findByTestId('wereld', {}, RUIM)).toBeTruthy();
  // Op hetzelfde briefje staat waar je was.
  expect(leven.briefjes).toHaveLength(2);
  expect(leven.briefjes[1]).toBe(leven.briefjes[0]);
}, 30_000);

test.each([true, false])('een nieuwe plek vanuit de wereld ruimt de oude op, en onthoudt of je was ingecheckt (%s)', async (ingecheckt) => {
  await opent();
  const wereld = await screen.findByTestId('wereld', {}, RUIM);
  leven.briefjes[0]!.plek = { ingecheckt };
  await klik(wereld);
  await klik(await screen.findByRole('button', { name: 'Begin hier' }, RUIM));
  expect(await screen.findByTestId('wereld', {}, RUIM)).toBeTruthy();
  // Precies één oude wereld opgeruimd en één nieuwe gemaakt, met een leeg briefje.
  expect(leven.weg).toBe(1);
  expect(leven.briefjes).toHaveLength(2);
  expect(leven.briefjes[1]!.plek).toBeNull();
  expect(leven.begin[1]).toEqual({ id: 'RTD', ...(ingecheckt && { uitgecheckt: true }) });
  // Er ligt niets meer onder: de browser onthoudt geen oude wereld.
  expect(history.state).toEqual({ diepte: 0 });
}, 30_000);
