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

test('één drukke bezoeker houdt de rest niet tegen', async () => {
  const app = new Hono().use(begrens(10, 2)).get('/', (c) => c.text('ok'));
  const vraag = async (adres: string) => (await app.request('/', { headers: { 'x-forwarded-for': adres } })).status;
  const druk = [];
  for (let i = 0; i < 30; i++) druk.push(await vraag('192.0.2.1'));
  expect(druk.filter((status) => status === 200)).toHaveLength(2);
  expect(await vraag('192.0.2.2')).toBe(200);
});
