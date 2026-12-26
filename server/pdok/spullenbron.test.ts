// @vitest-environment node
import { expect, test, vi } from 'vitest';
import { haalBuitenspullen } from './buitenspullen.ts';
import { haalObjecten } from './plattegrond.ts';

vi.mock('./plattegrond.ts', () => ({
  TRAAG: {}, haalObjecten: vi.fn(), plekVan: (code: string) => Promise.resolve(code === 'XX' ? null : { lat: 52, lng: 4 }),
}));

test('een kapotte kaartbron geeft "later" in plaats van een fout, en een volgende vraag probeert het opnieuw', async () => {
  vi.mocked(haalObjecten).mockRejectedValue(new Error('stuk'));
  expect(await haalBuitenspullen('DT')).toBe('later');
  vi.mocked(haalObjecten).mockResolvedValue([]);
  expect(await haalBuitenspullen('DT')).toEqual({});
});

test('veel stations tegelijk geeft nooit meer dan vier vragen tegelijk aan de bron', async () => {
  let [bezig, meeste] = [0, 0];
  vi.mocked(haalObjecten).mockImplementation(async () => {
    meeste = Math.max(meeste, ++bezig);
    await new Promise((klaar) => setTimeout(klaar, 1));
    bezig--;
    return [];
  });
  await Promise.all(Array.from({ length: 30 }, (_, i) => haalBuitenspullen(`S${i}`)));
  expect(meeste).toBe(4);
  expect(await haalBuitenspullen('XX')).toBe('onbekend');
});
