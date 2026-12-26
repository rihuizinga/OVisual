import { afterEach, expect, test, vi } from 'vitest';
import { maakStraatrekenaar } from './rekenaar';

afterEach(() => vi.unstubAllGlobals());

function opzet() {
  const beeld = { close: vi.fn() };
  vi.stubGlobal('OffscreenCanvas', class {});
  vi.stubGlobal('createImageBitmap', vi.fn(async () => beeld));
  const werker = { postMessage: vi.fn(), terminate: vi.fn() };
  const rekenaar = maakStraatrekenaar({ delen: [], openingen: [], straal: 420 }, null, vi.fn(), () => werker as unknown as Worker);
  return { rekenaar, beeld, soorten: () => werker.postMessage.mock.calls.map(([opdracht]) => (opdracht as { soort: string }).soort) };
}
const FOTO = { width: 2048 } as HTMLImageElement;

test('de straat wacht niet op de foto en krijgt daarna de kleuren ervan', async () => {
  const { rekenaar, soorten } = opzet();
  rekenaar.legRond([0, 0]);
  await vi.waitFor(() => expect(soorten()).toEqual(['buurt', 'plek']));
  await rekenaar.zetFoto(FOTO);
  await vi.waitFor(() => expect(soorten()).toEqual(['buurt', 'plek', 'foto', 'plek']));
});

test('komt de foto nooit of ben je al weg, dan gebeurt er niets', async () => {
  const { rekenaar, beeld, soorten } = opzet();
  await rekenaar.zetFoto(null);
  rekenaar.stop();
  await rekenaar.zetFoto(FOTO);
  expect(beeld.close).toHaveBeenCalled();
  expect(soorten()).not.toContain('foto');
});
