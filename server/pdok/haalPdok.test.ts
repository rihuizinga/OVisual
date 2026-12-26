// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { haalPdok } from './haalPdok.ts';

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
