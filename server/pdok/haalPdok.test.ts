// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { haalAllePaginas, haalPdok } from './haalPdok.ts';

afterEach(() => vi.unstubAllGlobals());

const GEDULD = { pogingen: 3, wachttijdMs: 1000 };
const storing = () => new Response('', { status: 503 });

test('probeert het opnieuw na een storing', async () => {
  const haal = vi.fn().mockResolvedValueOnce(storing()).mockRejectedValueOnce(new Error('weg'));
  haal.mockResolvedValueOnce(Response.json({ goed: true }));
  vi.stubGlobal('fetch', haal);
  expect(await haalPdok('https://x', GEDULD, 0)).toEqual({ goed: true });
});

test('geeft het op na drie pogingen', async () => {
  const haal = vi.fn(async () => storing());
  vi.stubGlobal('fetch', haal);
  await expect(haalPdok('https://x', GEDULD, 0)).rejects.toThrow('503');
  expect(haal).toHaveBeenCalledTimes(3);
});

const pagina = (nummer: number, volgende?: string) => {
  const links = [{ rel: 'self', href: 'https://x/nu' }, ...(volgende ? [{ rel: 'next', href: volgende }] : [])];
  return Response.json({ features: [nummer], links });
};

test("haalt alle pagina's op, ook na een storing halverwege", async () => {
  const haal = vi.fn().mockResolvedValueOnce(pagina(1, 'https://x/2')).mockResolvedValueOnce(storing()).mockResolvedValueOnce(pagina(2));
  vi.stubGlobal('fetch', haal);
  expect(await haalAllePaginas('https://x/1', GEDULD, 0)).toEqual([1, 2]);
  expect(haal.mock.calls.map(([url]) => url as string)).toEqual(['https://x/1', 'https://x/2', 'https://x/2']);
});

test('geeft liever niets dan een halve kaart', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(pagina(1, 'https://x/2')).mockImplementation(async () => storing()));
  await expect(haalAllePaginas('https://x/1', GEDULD, 0)).rejects.toThrow('503');
  vi.stubGlobal('fetch', vi.fn(async () => pagina(1, 'https://x/2')));
  await expect(haalAllePaginas('https://x/1', GEDULD, 0)).rejects.toThrow("pagina's");
  vi.stubGlobal('fetch', vi.fn(async () => pagina(1, 'https://ergens-anders/2')));
  await expect(haalAllePaginas('https://x/1', GEDULD, 0)).rejects.toThrow('andere site');
});
