import { afterEach, expect, test, vi } from 'vitest';
import { vraagBeurt } from './beurt';

const even = () => new Promise((klaar) => setTimeout(klaar));
afterEach(() => vi.unstubAllGlobals());

async function begonnen(metVinger: boolean) {
  vi.stubGlobal('matchMedia', () => ({ matches: metVinger }));
  const volgorde: string[] = [];
  const beurten = ['een', 'twee', 'drie'].map((naam) => {
    const beurt = vraagBeurt();
    void beurt.begin.then(() => volgorde.push(naam));
    return beurt;
  });
  await even();
  return { volgorde, beurten };
}

test('op een telefoon begint de volgende straat pas als de vorige klaar is, ook als er een tussenuit valt', async () => {
  const { volgorde, beurten } = await begonnen(true);
  expect(volgorde).toEqual(['een']);
  beurten[1]!.klaar();
  await even();
  expect(volgorde).toEqual(['een']);
  beurten[0]!.klaar();
  await even();
  expect(volgorde).toEqual(['een', 'twee', 'drie']);
  beurten[2]!.klaar();
});

test('op een computer gaan ze tegelijk', async () => {
  expect((await begonnen(false)).volgorde).toEqual(['een', 'twee', 'drie']);
});
