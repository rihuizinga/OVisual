import { afterEach, expect, test, vi } from 'vitest';
import { samen } from './centrum';
import { omgevingService } from './omgevingService';

vi.mock('../../lib/wegen/inpakken', () => ({ pakUit: () => ({ wegdelen: [], terrein: [] }) }));
afterEach(() => vi.unstubAllGlobals());

test('de bomen van het centrum komen mee met die van het station', async () => {
  const antwoord = (adres: string) => ({
    spullen: { boom: [[52, adres.includes('centrum') ? 4.2 : 4.1]] },
  });
  vi.stubGlobal('fetch', (adres: string) => Promise.resolve(new Response(JSON.stringify(antwoord(adres)))));
  expect(await omgevingService.buitenspullen('DT')).toEqual({ boom: [[52, 4.1], [52, 4.2]] });
});

test('twee lijsten worden één, zonder de eerste te veranderen', () => {
  const eerst = { bank: [[1, 2] as const] };
  expect(samen(eerst, { bank: [[3, 4]], boom: [[5, 6]] })).toEqual({ bank: [[1, 2], [3, 4]], boom: [[5, 6]] });
  expect(eerst.bank).toHaveLength(1);
});
