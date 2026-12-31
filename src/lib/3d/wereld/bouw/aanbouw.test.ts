import { existsSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { stadsdelen, verVan } from '@/services/omgeving/stadsdelen';
import type { Stadsstuk } from '@/services/omgeving/vasteKaart';
import { GAAT_M, KOMT_M, maakAanbouwer } from './aanbouw';

const huis = (lat: number, lng: number) => ({ laag: 'pand', randen: [[[lat, lng]]] });
const grond = { wegdelen: [], terrein: [huis(52.009, 4.35), huis(52.01, 4.3515)] } as unknown as Grond;
const stuk: Stadsstuk = { grond, spullen: {} };
/** Bij de tramhalte, op het station, en midden in Hof van Delft. */
const [HALTE, THUIS, HOF] = [{ x: -300, y: 0, z: -1050 }, { x: 0, y: 0, z: 0 }, { x: -900, y: 0, z: -410 }];

function opzet(haal: (code: string, naam: string) => Promise<Stadsstuk | null>) {
  const lijst: string[] = [];
  let [ligt, thuis] = [true, true];
  const zet = (wat: string) => (nieuw: unknown) => {
    lijst.push(`${wat} ${nieuw ? 'erbij' : 'weg'}`);
    return true;
  };
  const straat = { ligt: () => ligt, aanbouw: { zet: zet('lopen'), zetSpullen: () => {} } };
  const { ververs: bouwAan, grond: opKaart } = maakAanbouwer({
    code: 'DT', haal, thuis: () => thuis, aarde: { breidUit: zet('beeld') },
    station: { straat } as unknown as Parameters<typeof maakAanbouwer>[0]['station'],
  });
  const klaar = () => new Promise((verder) => setTimeout(verder, 0));
  return { bouwAan, opKaart, lijst, klaar, zetLigt: (nieuw: boolean) => void (ligt = nieuw), vliegWeg: () => void (thuis = false) };
}

const namen = (haal: ReturnType<typeof vi.fn>) => haal.mock.calls.map(([, naam]) => naam as string);

test('op het station halen we niets op', async () => {
  const haal = vi.fn(async () => stuk);
  const { bouwAan, klaar } = opzet(haal);
  bouwAan(1, THUIS, false);
  await klaar();
  expect(haal).not.toHaveBeenCalled();
});

test('loop je een wijk in, dan komt alleen wat dichtbij is, in één keer, en het gaat weg als je terug bent', async () => {
  const haal = vi.fn(async (_: string, naam: string) => ({ ...stuk, naam }));
  const { bouwAan, lijst, klaar, opKaart } = opzet(haal);
  expect(opKaart()).toBeNull();
  for (let i = 0; i < 5; i++) {
    bouwAan(0.1, HOF, false);
    await klaar();
  }
  expect(namen(haal)).toEqual(['west']);
  expect(opKaart()!.terrein).toHaveLength(2);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
  // Een buurt verder komt de volgende erbij, en de eerste blijft.
  for (let i = 0; i < 3; i++) {
    bouwAan(0.1, { ...HOF, z: -450 }, false);
    await klaar();
  }
  expect(namen(haal)).toEqual(['west', 'noordwest']);
  expect(lijst).toHaveLength(4);
  // Een eindje bij noordwest vandaan: alleen daarvoor bouwen we niet alles opnieuw.
  const tussen = { x: -100, y: 0, z: -300 };
  const noordwest = stadsdelen('DT').find(({ naam }) => naam === 'noordwest')!;
  expect(verVan(noordwest, tussen)).toBeGreaterThan(GAAT_M);
  bouwAan(0.1, tussen, false);
  expect(lijst).toHaveLength(4);
  bouwAan(0.1, THUIS, false);
  // West ligt op 340 meter van het station: dat blijft nog even, zodat het niet steeds komt en gaat.
  expect(lijst).toHaveLength(6);
  bouwAan(0.1, { ...THUIS, x: 60 }, false);
  expect(lijst.slice(-2)).toEqual(['beeld weg', 'lopen weg']);
  expect(opKaart()).toBeNull();
});

test('in de tram komt het stuk bij de halte alvast, en het blijft zolang je er bent', async () => {
  const haal = vi.fn(async () => stuk);
  const { bouwAan, lijst, klaar } = opzet(haal);
  bouwAan(0.1, THUIS, true);
  await klaar();
  bouwAan(0.1, THUIS, true);
  expect(namen(haal)).toEqual(['noord']);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
  bouwAan(0.1, HALTE, false);
  await klaar();
  expect(namen(haal).filter((naam) => naam === 'noord')).toHaveLength(1);
});

test('lukt het niet, dan proberen we het even later weer', async () => {
  const haal = vi.fn<() => Promise<Stadsstuk | null>>().mockResolvedValueOnce(null).mockResolvedValue(stuk);
  const { bouwAan, lijst, klaar } = opzet(haal);
  bouwAan(1, HOF, false);
  await klaar();
  bouwAan(1, HOF, false);
  expect(haal).toHaveBeenCalledTimes(1);
  bouwAan(20, HOF, false);
  await klaar();
  bouwAan(1, HOF, false);
  expect(haal).toHaveBeenCalledTimes(2);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
});

test('ligt de straat bij het station er nog niet, dan wacht het stuk', async () => {
  const { bouwAan, lijst, klaar, zetLigt } = opzet(async () => stuk);
  zetLigt(false);
  bouwAan(1, HOF, false);
  await klaar();
  bouwAan(1, HOF, false);
  expect(lijst).toEqual([]);
  zetLigt(true);
  bouwAan(1, HOF, false);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
});

test('vlieg je ver weg, dan gaan de straten mee weg', async () => {
  const { bouwAan, lijst, klaar, vliegWeg } = opzet(async () => stuk);
  bouwAan(1, HOF, false);
  await klaar();
  bouwAan(1, HOF, false);
  vliegWeg();
  bouwAan(1, HOF, false);
  expect(lijst.slice(-2)).toEqual(['beeld weg', 'lopen weg']);
});

test('voor elk stuk is er een kaart, en een plek buiten alle stukken ligt er echt buiten', () => {
  for (const { naam } of stadsdelen('DT')) expect(existsSync(`src/services/omgeving/kaarten/DT-${naam}.json`), naam).toBe(true);
  expect(stadsdelen('UT')).toEqual([]);
  expect(stadsdelen('DT').every((deel) => verVan(deel, THUIS) > KOMT_M)).toBe(true);
});

test('een mislukte aanvraag geeft de wijk vrij voor een nieuwe poging', async () => {
  const haal = vi.fn(async () => stuk).mockRejectedValueOnce(new Error('offline'));
  const { bouwAan, klaar, lijst } = opzet(haal);
  bouwAan(1, HOF, false);
  await klaar();
  bouwAan(6, HOF, false);
  await klaar();
  bouwAan(1, HOF, false);
  expect(namen(haal)).toEqual(['west', 'west']);
  expect(lijst).toEqual(['beeld erbij', 'lopen erbij']);
});
