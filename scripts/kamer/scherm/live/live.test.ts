// @vitest-environment jsdom
import { beforeEach, expect, test, vi } from 'vitest';
import type { Stand } from '../../typen.ts';
import { balktekst } from '../onderdelen.ts';
import { type Database, leesMee, zoekDatabase } from './meelezen.ts';
import { maakVenster } from './venster.ts';

const stand = { bron: 'momentopname', gemaakt: '2026-12-26T10:08:00Z' } as Stand;
const na = (seconden: number) => Date.parse(stand.gemaakt) + seconden * 1000;

test('de balk zegt alleen live als er nieuws binnenkomt en dat vers is', () => {
  expect(balktekst(stand, undefined, na(3), true)).toBe('Live, zojuist bijgewerkt');
  expect(balktekst(stand, undefined, na(44), true)).toBe('Live, 40 sec geleden');
  expect(balktekst(stand, undefined, na(130), true)).toBe('Live, 2 min geleden');
  expect(balktekst(stand, undefined, na(8 * 60), true)).toBe('Laatste stand van 11:08, 8 min geleden');
  expect(balktekst(stand, undefined, na(3), false)).toBe('Laatste stand van 11:08, zojuist');
  expect(balktekst(stand, na(-600), na(3), true)).toBe('Terug naar 26 dec 10:58');
});

beforeEach(() => {
  document.body.innerHTML = '<dialog><h2></h2><div class="inhoud"></div></dialog>';
});

function hangOp() {
  const dialoog = document.querySelector('dialog')!;
  dialoog.showModal = () => dialoog.setAttribute('open', '');
  return { dialoog, venster: maakVenster(dialoog) };
}
const uitklap = (tekst: string) =>
  `<p>${tekst}</p><details><summary>Voor ontwikkelaars</summary></details><details><summary>Eerder (${tekst})</summary></details>`;

test('een open paneel blijft open bij nieuws, op dezelfde plek en met dezelfde delen uitgeklapt', () => {
  const { dialoog, venster } = hangOp();
  let tekst = 'eerst';
  venster.open(() => ({ kop: 'Tess', inhoud: uitklap(tekst) }));
  dialoog.querySelector('details')!.open = true;
  dialoog.scrollTop = 120;
  tekst = 'daarna';
  venster.ververs();
  expect(dialoog.open).toBe(true);
  expect(dialoog.querySelector('p')!.textContent).toBe('daarna');
  expect([...dialoog.querySelectorAll('details')].map(({ open }) => open)).toEqual([true, false]);
  expect(dialoog.scrollTop).toBe(120);
});

test('een dicht paneel gaat door nieuws niet open', () => {
  const { dialoog, venster } = hangOp();
  venster.ververs();
  expect(dialoog.open).toBe(false);
});

test('zonder database gebeurt er niets, en een storing maakt niets stuk', async () => {
  const nieuw = vi.fn();
  for (const claude of [undefined, {}, { use: async () => null }, { use: async () => Promise.reject(new Error('weg')) }]) {
    window.claude = claude;
    expect(await zoekDatabase()).toBeNull();
  }
  leesMee({} as Database, nieuw);
  expect(nieuw).not.toHaveBeenCalled();
});

test('de pagina luistert één keer en leest alleen een document dat bestaat', async () => {
  const nieuw = vi.fn();
  const onSnapshot = vi.fn((stuur: (opname: { exists: boolean; data: () => unknown }) => void) => {
    stuur({ exists: false, data: () => undefined });
    stuur({ exists: true, data: () => 'stand' });
  });
  const doc = vi.fn(() => ({ onSnapshot }));
  window.claude = { use: async () => ({ doc }) };
  leesMee((await zoekDatabase())!, nieuw);
  expect(doc).toHaveBeenCalledWith('kamer/nu');
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  expect(nieuw.mock.calls).toEqual([['stand']]);
});
