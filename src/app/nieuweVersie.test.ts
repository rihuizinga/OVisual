import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { herlaadBijNieuweVersie } from './nieuweVersie';
import { bewaarOpenSchermen, leesOpenSchermen } from './openReis';
import type { Scherm } from './schermen';

const pagina = (naam: string) => `<!doctype html><script type="module" src="/assets/${naam}.js"></script>`;
const online = (naam: string) => vi.stubGlobal('fetch', async () => new Response(pagina(naam)));

beforeEach(() => {
  document.head.innerHTML = '<script type="module" src="/assets/oud.js"></script>';
});
afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
  document.head.innerHTML = '';
});

test('herlaadt één keer per nieuwe versie, en nooit in een kringetje', async () => {
  const herlaad = vi.fn();
  online('nieuw');
  expect(await herlaadBijNieuweVersie(herlaad)).toBe('herlaadt');
  expect(await herlaadBijNieuweVersie(herlaad)).toBe('zelfde versie');
  expect(herlaad).toHaveBeenCalledOnce();
  online('nog nieuwer');
  expect(await herlaadBijNieuweVersie(herlaad)).toBe('herlaadt');
});

test('geeft internet om de beurt de oude en de nieuwe versie, dan blijft hij niet herladen', async () => {
  const herlaad = vi.fn();
  const [open, ander] = ['oud', 'nieuw'];
  online(ander);
  await herlaadBijNieuweVersie(herlaad);
  document.head.innerHTML = pagina(ander).replace('<!doctype html>', '');
  online(open);
  expect(await herlaadBijNieuweVersie(herlaad)).toBe('zelfde versie');
  expect(herlaad).toHaveBeenCalledOnce();
});

test('herlaadt niet zonder internet of bij dezelfde versie', async () => {
  const herlaad = vi.fn();
  online('oud');
  expect(await herlaadBijNieuweVersie(herlaad)).toBe('zelfde versie');
  vi.stubGlobal('fetch', async () => { throw new TypeError('weg'); });
  expect(await herlaadBijNieuweVersie(herlaad)).toBe('geen verbinding');
  expect(herlaad).not.toHaveBeenCalled();
});

test('brengt ook een scherm zonder reis terug, maar alleen na zelf herladen', async () => {
  const stapel: Scherm[] = [{ soort: 'wereld', station: { id: 'RTD', naam: 'Rotterdam Centraal' } }, { soort: 'vliegen' }];
  bewaarOpenSchermen(stapel);
  expect(leesOpenSchermen()).toHaveLength(1);
  online('nieuw');
  await herlaadBijNieuweVersie(vi.fn());
  expect(leesOpenSchermen()).toEqual(stapel);
});
