import { expect, test, vi } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import type { Stadsstuk } from '@/services/omgeving/vasteKaart';
import { maakAanbouwer } from './aanbouw';

const midden = { lat: 52, lng: 4.35 };
const huis = (lat: number, lng: number) => ({ laag: 'pand', randen: [[[lat, lng]]] });
/** Een blok van ongeveer 100 bij 100 meter, een kilometer naar het noorden. */
const grond = { wegdelen: [], terrein: [huis(52.009, 4.35), huis(52.01, 4.3515)] } as unknown as Grond;
const stuk: Stadsstuk = { grond, spullen: {} };
const [DAAR, THUIS] = [{ x: 50, y: 0, z: -1050 }, { x: 0, y: 0, z: 0 }];

function opzet(haal: () => Promise<Stadsstuk | null>) {
  const lijst: string[] = [];
  let [ligt, thuis] = [true, true];
  const zet = (wat: string) => (nieuw: unknown) => {
    lijst.push(`${wat} ${nieuw ? 'erbij' : 'weg'}`);
    return true;
  };
  const straat = { ligt: () => ligt, aanbouw: { zet: zet('lopen'), zetSpullen: () => {} } };
  const bouwAan = maakAanbouwer({
    code: 'DT', haal, thuis: () => thuis, aarde: { breidUit: zet('beeld') },
    station: { midden, straat } as unknown as Parameters<typeof maakAanbouwer>[0]['station'],
  });
  const klaar = () => new Promise((verder) => setTimeout(verder, 0));
  return { bouwAan, lijst, klaar, zetLigt: (nieuw: boolean) => void (ligt = nieuw), vliegWeg: () => void (thuis = false) };
}

test('zonder tram halen we niets op', async () => {
  const haal = vi.fn(async () => stuk);
  const { bouwAan, klaar } = opzet(haal);
  bouwAan(1, THUIS, false);
  await klaar();
  expect(haal).not.toHaveBeenCalled();
});

test('in de tram komt het stuk erbij, het blijft zolang je er bent, en gaat weg als je terugloopt', async () => {
  const haal = vi.fn(async () => stuk);
  const { bouwAan, lijst, klaar } = opzet(haal);
  for (let i = 0; i < 5; i++) {
    bouwAan(0.1, THUIS, true);
    await klaar();
  }
  expect(haal).toHaveBeenCalledTimes(1);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
  bouwAan(0.1, DAAR, false);
  expect(lijst).toHaveLength(2);
  bouwAan(0.1, { ...DAAR, z: -800 }, false);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij', 'beeld weg', 'lopen weg']);
  // Een volgende rit haalt het opnieuw op.
  bouwAan(0.1, THUIS, true);
  expect(haal).toHaveBeenCalledTimes(2);
});

test('lukt het niet, dan proberen we het even later weer', async () => {
  const haal = vi.fn<() => Promise<Stadsstuk | null>>().mockResolvedValueOnce(null).mockResolvedValue(stuk);
  const { bouwAan, lijst, klaar } = opzet(haal);
  bouwAan(1, THUIS, true);
  await klaar();
  bouwAan(1, THUIS, true);
  expect(haal).toHaveBeenCalledTimes(1);
  bouwAan(20, THUIS, true);
  await klaar();
  bouwAan(1, THUIS, true);
  expect(haal).toHaveBeenCalledTimes(2);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
});

test('ligt de straat bij het station er nog niet, dan wacht het stuk', async () => {
  const { bouwAan, lijst, klaar, zetLigt } = opzet(async () => stuk);
  zetLigt(false);
  bouwAan(1, THUIS, true);
  await klaar();
  bouwAan(1, THUIS, true);
  expect(lijst).toEqual([]);
  zetLigt(true);
  bouwAan(1, THUIS, true);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
});

test('vlieg je zo ver weg dat er andere grond ligt, dan gaat het stuk ook weg', async () => {
  const { bouwAan, lijst, klaar, vliegWeg } = opzet(async () => stuk);
  bouwAan(1, THUIS, true);
  await klaar();
  bouwAan(1, THUIS, true);
  vliegWeg();
  bouwAan(1, DAAR, false);
  expect(lijst.slice(2)).toEqual(['beeld weg', 'lopen weg']);
});
