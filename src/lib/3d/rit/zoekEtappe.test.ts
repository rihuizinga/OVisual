import { expect, test, vi } from 'vitest';
import type { Etappe, Halte, Reis, Vertrek } from '@/services/ov/types';
import { zoekEtappe } from './zoekEtappe';

const halte = (id: string, naam: string, soort: 'trein' | 'bus' = 'trein'): Halte => ({ id, naam, toelichting: null, soorten: [soort] });
const DELFT = halte('DT', 'Delft');
const vertrek = { rit: '5149', bestemming: 'Dordrecht', via: [] as string[], gepland: '2026-12-26T23:10:00.000Z' } as Vertrek;
const stop = (halteId: string) => ({ halteId, halte: halteId });
const etappe = (ritnummer: string, van = 'DT', vervalt = false) =>
  ({ ritnummer, vervalt, vertrek: stop(van), tussenstops: [stop('DTCP')], aankomst: stop('DDR') }) as unknown as Etappe;

const bron = (...etappes: Etappe[]) => ({
  zoekHaltes: vi.fn(async () => [halte('halte_1', 'Dordrecht', 'bus'), halte('DDZD', 'Dordrecht Zuid'), halte('DDR', 'Dordrecht')]),
  planReis: vi.fn(async () => etappes.map((een) => ({ etappes: [een] })) as Reis[]),
});

test('vindt de stops van precies deze rit, met de Nederlandse datum en tijd', async () => {
  const zoek = bron(etappe('1'), etappe('5149'));
  expect((await zoekEtappe(zoek, DELFT, vertrek))?.ritnummer).toBe('5149');
  expect(zoek.planReis).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ van: DELFT, naar: expect.objectContaining({ id: 'DDR' }), datum: '2026-12-27', tijd: '00:10' }),
  );
});

test('geeft niets als de rit er niet bij zit, vervalt, ergens anders begint of een onbekend eindpunt heeft', async () => {
  expect(await zoekEtappe(bron(etappe('1')), DELFT, vertrek)).toBeNull();
  expect(await zoekEtappe(bron(etappe('5149', 'DT', true)), DELFT, vertrek)).toBeNull();
  expect(await zoekEtappe(bron(etappe('5149', 'RTD')), DELFT, vertrek)).toBeNull();
  const onbekend = bron(etappe('5149'));
  expect(await zoekEtappe(onbekend, DELFT, { ...vertrek, bestemming: 'Parijs' })).toBeNull();
  expect(onbekend.planReis).not.toHaveBeenCalled();
});

test('noemt de planner een trage trein niet, dan zoeken we hem naar zijn eerste stop', async () => {
  const zoek = {
    zoekHaltes: vi.fn(async (tekst: string) => [tekst === 'Schiedam' ? halte('SDM', 'Schiedam Centrum') : halte('DDR', tekst)]),
    planReis: vi.fn(async ({ naar }: { naar: Halte }) => [{ etappes: [etappe(naar.id === 'SDM' ? '5149' : '1')] }] as Reis[]),
  };
  expect((await zoekEtappe(zoek, DELFT, { ...vertrek, via: ['Schiedam C.', 'Rotterdam C.'] }))?.ritnummer).toBe('5149');
  expect(zoek.planReis).toHaveBeenCalledTimes(2);
});
