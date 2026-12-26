// @vitest-environment node
import { Hono } from 'hono';
import { afterEach, expect, test, vi } from 'vitest';
import { alleenEigenSite, begrens } from './toegang.ts';

afterEach(() => vi.unstubAllEnvs());

test('laat alleen onze eigen website toe', async () => {
  vi.stubEnv('WEBSITE', 'https://voorbeeld.nl');
  const app = new Hono().use(alleenEigenSite()).get('/', (c) => c.text('ok'));
  const toegestaan = async (Origin: string) =>
    (await app.request('/', { headers: { Origin } })).headers.get('Access-Control-Allow-Origin');
  expect(await toegestaan('https://voorbeeld.nl')).toBe('https://voorbeeld.nl');
  expect(await toegestaan('https://ergens-anders.nl')).toBeNull();
});

test('remt af boven het maximum', async () => {
  const app = new Hono().use(begrens(1)).get('/', (c) => c.text('ok'));
  expect((await app.request('/')).status).toBe(200);
  expect((await app.request('/')).status).toBe(429);
});
