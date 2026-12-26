// @vitest-environment node
import { symlinkSync } from 'node:fs';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { maakBalie } from '../balie.ts';
import { maakInzage } from '../bron/inzage.ts';
import { maakVerzoeken } from '../verzoeken.ts';
import { maakProefproject, TREIN } from './proefproject.ts';

const BAK = 'src/lib/3d/trein/bak.ts';
const proef = maakProefproject();
let balie: ReturnType<typeof maakBalie>;
let gestart = 0;
let POORT = 0;

/** Laat het systeem een vrije poort kiezen, zodat andere proeven op deze computer niet in de weg zitten. */
const vrijePoort = () =>
  new Promise<number>((klaar) => {
    const even = createServer().listen(0, '127.0.0.1', () => {
      const { port } = even.address() as AddressInfo;
      even.close(() => klaar(port));
    });
  });

beforeAll(async () => {
  POORT = await vrijePoort();
  proef.handeling('Edit', { file_path: `${proef.werkmap}/${BAK}` });
  proef.schrijf(BAK, 'export const bak = 9;\n');
  proef.schrijf('.env', 'GEHEIM=ook-niet\n');
  proef.schrijfHoofd('src/lib/gewoon.ts', 'export const x = 1;\n');
  symlinkSync('/etc/hostname', join(proef.project, 'src/lib/uitweg.ts'));
  proef.git(proef.project, 'add', '-A');
  proef.git(proef.project, 'commit', '-qm', 'Snelkoppeling');
  const kamer = proef.kamer();
  const eerste = await kamer.verzamel();
  balie = maakBalie({
    poort: POORT,
    eerste,
    scherm: { script: '', stijl: '' },
    inzage: maakInzage(proef.project, kamer.meetmap, () => eerste, kamer.logs),
    acties: { meten: () => (gestart += 1) === 1 },
    verzoeken: maakVerzoeken(kamer.geheugen.map),
  });
  await new Promise<void>((klaar) => balie.open().once('listening', klaar));
});
afterAll(() => {
  balie.server.close();
  proef.ruimOp();
});

/** Met `node:http`, want `fetch` laat je geen valse Host sturen. */
function vraag(path: string, headers: Record<string, string> = {}, method = 'GET', lijf = ''): Promise<[number, string]> {
  return new Promise((klaar, fout) => {
    const verzoek = request({ host: '127.0.0.1', port: POORT, path, method, headers }, (uit) => {
      let tekst = '';
      uit.on('data', (deel) => (tekst += String(deel))).on('end', () => klaar([uit.statusCode!, tekst]));
    });
    verzoek.on('error', fout).end(lijf);
  });
}
const metSleutel = () => ({ 'x-sleutel': balie.sleutel });

test('luistert alleen op deze computer', () => {
  expect((balie.server.address() as AddressInfo).address).toBe('127.0.0.1');
});

test('een vreemde website of een vreemd adres komt er niet in', async () => {
  expect((await vraag('/stand', { host: 'kwaad.nl' }))[0]).toBe(403);
  expect((await vraag('/stand', { origin: 'https://kwaad.nl' }))[0]).toBe(403);
  expect((await vraag('/actie/meten', { ...metSleutel(), origin: 'https://kwaad.nl' }, 'POST'))[0]).toBe(403);
  expect(gestart).toBe(0);
});

test('zonder sleutel kun je geen code zien en niets starten', async () => {
  expect((await vraag(`/bron?pad=${BAK}`))[0]).toBe(401);
  expect((await vraag(`/bron?pad=${BAK}`, { 'x-sleutel': 'fout' }))[0]).toBe(401);
  expect((await vraag('/actie/meten', {}, 'POST'))[0]).toBe(401);
  expect(gestart).toBe(0);
});

test('met sleutel zie je de code en wat een agent veranderde', async () => {
  expect(await vraag(`/bron?pad=${BAK}`, metSleutel())).toEqual([200, 'export const bak = 1;\n']);
  expect(await vraag(`/bron?pad=${BAK}&agent=${TREIN}`, metSleutel())).toEqual([200, 'export const bak = 9;\n']);
  const [, verschil] = await vraag(`/verschil?pad=${BAK}&agent=${TREIN}`, metSleutel());
  expect(verschil).toMatch(/-export const bak = 1;\n\+export const bak = 9;/);
});

test.each(['.env', `.env&agent=${TREIN}`, '../../etc/passwd', '/etc/passwd', 'src/../.env', 'src/lib/uitweg.ts', '.git/config'])(
  '%s is nooit te bekijken',
  async (pad) => {
    expect((await vraag(`/bron?pad=${pad}`, metSleutel()))[0]).toBe(404);
    expect((await vraag(`/verschil?pad=${pad}`, metSleutel()))[1]).not.toMatch(/GEHEIM|root:/);
  },
);

test('acties starten echt, en een tweede klik hoort dat er al iets loopt', async () => {
  expect((await vraag('/actie/meten', metSleutel(), 'POST'))[0]).toBe(202);
  expect((await vraag('/actie/meten', metSleutel(), 'POST'))[0]).toBe(409);
  expect((await vraag('/actie/constructor', metSleutel(), 'POST'))[0]).toBe(404);
});

test('een verzoek wordt bewaard voor de hoofdarchitect', async () => {
  expect((await vraag('/actie/verzoek', metSleutel(), 'POST', '{"tekst":"  "}'))[0]).toBe(400);
  expect((await vraag('/actie/verzoek', metSleutel(), 'POST', 'x'.repeat(9000)))[0]).toBe(400);
  expect((await vraag('/actie/verzoek', metSleutel(), 'POST', '{"tekst":"Maak de kat blij"}'))[0]).toBe(200);
  expect((await vraag('/verzoeken', metSleutel()))[1]).toContain('Maak de kat blij');
});
