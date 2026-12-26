// @vitest-environment node
import { afterEach, expect, test, vi } from 'vitest';
import { zoekAlles } from '../planReis.ts';
import { leesbareHalte } from './leesbaar.ts';
import { scheeltEen } from './typefout.ts';

const station = (code: string, lang: string) => ({
  UICCode: '', code, land: 'NL', lat: 52, lng: 5, namen: { lang, middel: lang, kort: lang }, synoniemen: [], stationType: 'MEGA_STATION',
});
const STATIONS = [station('GVC', 'Den Haag Centraal'), station('ASD', 'Amsterdam Centraal')];
const GEBIEDEN = [
  { type: 'buurt', buurtnaam: 'Scheveningen Badplaats', centroide_ll: 'POINT(4.27775389 52.10971659)' },
  { type: 'wijk', wijknaam: 'Wijk 07 Scheveningen', centroide_ll: 'POINT(4.27340489 52.10420387)' },
];

function metBronnen(gebieden: unknown[] | null) {
  vi.stubGlobal('fetch', async (url: URL | string) => {
    if (!String(url).includes('pdok')) return Response.json({ payload: STATIONS });
    return gebieden ? Response.json({ response: { docs: gebieden } }) : new Response('', { status: 503 });
  });
}

afterEach(() => vi.unstubAllGlobals());

test('Scheveningen heeft geen halte met die naam, wel haltes in de buurt', async () => {
  metBronnen(GEBIEDEN);
  const haltes = await zoekAlles('Scheveningen');
  const kurhaus = haltes.find(({ naam }) => naam === 'Den Haag, Kurhaus');
  expect(kurhaus).toMatchObject({ toelichting: 'bij Scheveningen Badplaats', soorten: ['tram'] });
});

test('neemt geen gebied dat net anders heet, en verzint niets als de bron uitvalt', async () => {
  metBronnen([{ type: 'buurt', buurtnaam: 'Den Dam', centroide_ll: 'POINT(4.27 52.1)' }]);
  expect(await zoekAlles('dam square')).toEqual([]);
  metBronnen(null);
  expect(await zoekAlles('qwertyland')).toEqual([]);
});

test('vergeeft een typefout', async () => {
  metBronnen([]);
  expect((await zoekAlles('Amsterdm'))[0]!.naam).toBe('Amsterdam Centraal');
});

test('zet het station boven de bushalte, ook in het Engels', async () => {
  metBronnen([]);
  expect((await zoekAlles('the hague'))[0]!.naam).toBe('Den Haag Centraal');
});

test.each([
  ['utrect', 'utrecht', true], ['delfft', 'delft', true], ['dleft', 'delft', true], ['breda', 'broda', true], ['breda', 'brood', false],
])(
  '%s lijkt op %s: %s', (a, b, uitkomst) => expect(scheeltEen(a, b)).toBe(uitkomst),
);

test('maakt ruwe haltenamen leesbaar', () => {
  expect(leesbareHalte('[Utrecht Zuilen] OV halte Cartesiusweg richting Maarssen'))
    .toEqual({ naam: 'Utrecht Zuilen, halte Cartesiusweg', richting: 'richting Maarssen' });
  expect(leesbareHalte('Amsterdam, Dam')).toEqual({ naam: 'Amsterdam, Dam', richting: null });
});
