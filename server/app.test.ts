// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { app } from './app.ts';

afterEach(() => vi.unstubAllGlobals());

const REIS = '/api/reizen?van=UT&naar=RTD&datum=2026-07-01&tijd=09:30';

test('status meldt dat de server werkt', async () => {
  expect(await (await app.request('/api/status')).json()).toEqual({ status: 'ok' });
});

test('geeft de zoekvraag door aan NS, met zomertijd en opties', async () => {
  const haal = vi.fn<(url: URL) => Promise<Response>>(async () => Response.json({ trips: [] }));
  vi.stubGlobal('fetch', haal);
  const antwoord = await app.request(`${REIS}&via=LEDN&moment=aankomst&extraOverstaptijd=true`);
  expect(await antwoord.json()).toEqual([]);
  const parameters = Object.fromEntries(haal.mock.calls[0]![0].searchParams);
  expect(parameters).toEqual({
    fromStation: 'UT', toStation: 'RTD', viaStation: 'LEDN', dateTime: '2026-07-01T09:30:00+02:00',
    searchForArrival: 'true', searchForAccessibleTrip: 'false', addChangeTime: '10',
  });
});

test('geeft geen treintekening als die uitstaan', async () => {
  vi.stubEnv('TREINBEELDEN', 'nee');
  const haal = vi.fn();
  vi.stubGlobal('fetch', haal);
  expect((await app.request('/api/treinbeeld/virm_4')).status).toBe(404);
  expect(haal).not.toHaveBeenCalled();
  vi.unstubAllEnvs();
});

test.each(['van=UT', `${REIS.split('?')[1]}&via=../x`, REIS.split('?')[1]!.replace('09:30', '25:00')])(
  'weigert een ongeldige aanvraag: %s',
  async (vraag) => expect((await app.request(`/api/reizen?${vraag}`)).status).toBe(400),
);

test('lekt geen details als NS een fout geeft', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', async () => new Response('geheim', { status: 500 }));
  const antwoord = await app.request(REIS);
  expect(antwoord.status).toBe(502);
  expect(await antwoord.text()).not.toContain('geheim');
});

test('de gezondheidscheck valt niet onder de rem', async () => {
  let laatste = 200;
  for (let i = 0; i < 700; i++) laatste = (await app.request('/api/status')).status;
  expect(laatste).toBe(200);
});

test('onbekende stations en bijna gelijke vragen kosten geen extra verzoeken aan NS', async () => {
  const haal = vi.fn(async (url: URL) =>
    url.pathname.endsWith('/stations') ? Response.json({ payload: [{ code: 'UT', UICCode: '1' }] }) : new Response('', { status: 404 }));
  vi.stubGlobal('fetch', haal);
  // Verse modules: de stationslijst van een eerdere test zit anders nog in het geheugen.
  vi.resetModules();
  const { app: vers } = await import('./app.ts');
  const minuut = Math.floor(Date.now() / 60_000) * 60_000;
  const vraag = (station: string, moment: number) =>
    vers.request(`/api/trein?rit=4242&station=${station}&moment=${new Date(moment).toISOString()}`);
  expect((await vraag('XXXX', minuut)).status).toBe(400);
  expect((await vraag('UT', minuut + 90 * 24 * 3_600_000)).status).toBe(400);
  for (let i = 0; i < 40; i++) await vraag(i % 2 ? 'ut' : 'UT', minuut + i * 1000);
  expect(haal.mock.calls.filter(([url]) => url.pathname.includes('/trein/'))).toHaveLength(1);
});
