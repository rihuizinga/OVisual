import { afterEach, expect, test, vi } from 'vitest';
import { maakStraatrekenaar } from './rekenaar';

afterEach(() => vi.unstubAllGlobals());

function opzet() {
  const beeld = { close: vi.fn() };
  vi.stubGlobal('OffscreenCanvas', class {});
  vi.stubGlobal('createImageBitmap', vi.fn(async () => beeld));
  const werker = { postMessage: vi.fn(), terminate: vi.fn(), onmessage: null as ((bericht: object) => void) | null };
  const rekenaar = maakStraatrekenaar({ delen: [], openingen: [], straal: 420 }, null, vi.fn(), () => werker as unknown as Worker);
  const antwoord = () => werker.onmessage?.({ data: {} });
  const soorten = () => werker.postMessage.mock.calls.map(([opdracht]) => (opdracht as { soort: string }).soort);
  return { rekenaar, beeld, werker, antwoord, soorten };
}
const FOTO = { width: 2048 } as HTMLImageElement;

test('de straat wacht niet op de foto en krijgt daarna de kleuren ervan', async () => {
  const { rekenaar, soorten, antwoord } = opzet();
  rekenaar.legRond([0, 0]);
  await vi.waitFor(() => expect(soorten()).toEqual(['buurt', 'plek']));
  antwoord();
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

test('wie hard rijdt, krijgt na de plek van nu alleen de laatste plek', async () => {
  const { rekenaar, werker, soorten, antwoord } = opzet();
  for (const x of [0, 30, 60, 90]) rekenaar.legRond([x, 0]);
  await vi.waitFor(() => expect(soorten()).toEqual(['buurt', 'plek']));
  rekenaar.legRond([120, 0]);
  await Promise.resolve();
  antwoord();
  expect(soorten()).toEqual(['buurt', 'plek', 'plek']);
  expect(werker.postMessage.mock.lastCall![0]).toMatchObject({ midden: [120, 0] });
  antwoord();
  expect(soorten()).toHaveLength(3);
});

test('een werker zonder antwoord wordt gestopt en mag daarna geen berichten meer verwerken', async () => {
  vi.useFakeTimers();
  try {
    const { rekenaar, werker, soorten } = opzet();
    rekenaar.legRond([0, 0]);
    await vi.advanceTimersByTimeAsync(10001);
    expect(werker.terminate).toHaveBeenCalledOnce();
    rekenaar.stop();
    rekenaar.legRond([10, 0]);
    expect(soorten()).toEqual(['buurt', 'plek']);
  } finally {
    vi.useRealTimers();
  }
});

test('de werker ontvangt putten alleen bij wijzigingen, ook als de lijst leeg wordt', async () => {
  const { rekenaar, werker, antwoord } = opzet();
  rekenaar.zetInleg([{ soort: 'kolk', plek: [0, 1] }]);
  rekenaar.legRond([0, 0]);
  await vi.waitFor(() => expect(werker.postMessage).toHaveBeenCalledTimes(2));
  expect(werker.postMessage.mock.lastCall![0].inleg).toHaveLength(1);
  antwoord();
  rekenaar.legRond([40, 0]);
  await Promise.resolve();
  expect(werker.postMessage.mock.lastCall![0]).toEqual({ soort: 'plek', midden: [40, 0] });
  rekenaar.zetInleg([]);
  await Promise.resolve();
  antwoord();
  expect(werker.postMessage.mock.lastCall![0].inleg).toEqual([]);
  rekenaar.stop();
});

test('een telefoon laat een trage werker met voortgang doorwerken zonder dubbel rekenwerk', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { rekenaar, werker, antwoord, soorten } = opzet();
  try {
    rekenaar.legRond([0, 0]);
    await vi.advanceTimersByTimeAsync(15000);
    werker.onmessage?.({ data: 'voorbereid' });
    rekenaar.legRond([45, 0]);
    await vi.advanceTimersByTimeAsync(9000);
    expect(werker.terminate).not.toHaveBeenCalled();
    expect(soorten()).toEqual(['buurt', 'plek']);
    antwoord();
    expect(soorten()).toEqual(['buurt', 'plek', 'plek']);
    antwoord();
  } finally {
    rekenaar.stop();
    vi.useRealTimers();
  }
});
