import { afterEach, expect, test, vi } from 'vitest';
import type { Stationsgegevens } from '../plaats/stationsplaats';
import { maakVooruit } from './vooruit';

const DELFT_CAMPUS = { code: 'DTCP', naam: 'Delft Campus', spoor: '1' };
const ROTTERDAM = { code: 'RTD', naam: 'Rotterdam Centraal', spoor: '9' };
const kaart = (code: string) => ({ code }) as Stationsgegevens;

afterEach(() => vi.restoreAllMocks());

/** Bouwt in drie hapjes; `half` telt stations die halverwege zijn weggegooid. */
function opzet(haal = async ({ code }: { code: string }) => kaart(code) as Stationsgegevens | null) {
  const [half, opgeruimd]: [string[], string[]] = [[], []];
  const haler = vi.fn(haal);
  const vooruit = maakVooruit(haler, function* bouw({ code }) {
    let af = false;
    try {
      yield; yield; yield;
      af = true;
      return { code, kent: (spoor: string) => spoor !== '99', ververs: () => {}, opruimen: () => void opgeruimd.push(code) };
    } finally {
      if (!af) half.push(code);
    }
  });
  return { vooruit, haler, half, opgeruimd };
}

/** De kaart is binnen; daarna werken we door tot het station er staat. */
async function wacht(vooruit: ReturnType<typeof opzet>['vooruit']) {
  await new Promise((klaar) => setTimeout(klaar));
  for (let i = 0; i < 10; i++) vooruit.ververs(false);
}

test('de trein mag pas weg als het volgende station er staat, en we halen het maar één keer op', async () => {
  const { vooruit, haler } = opzet();
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(false);
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(false);
  await wacht(vooruit);
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(true);
  expect(haler).toHaveBeenCalledTimes(1);
});

test('naar een spoor dat het station niet kent, rijdt de trein niet', async () => {
  const { vooruit } = opzet();
  vooruit.vraag({ ...DELFT_CAMPUS, spoor: '99' });
  await wacht(vooruit);
  expect(vooruit.vraag({ ...DELFT_CAMPUS, spoor: '99' })).toBe('nooit');
});

test('stap je over op een andere trein, dan gaat het vorige station weg', async () => {
  const { vooruit, opgeruimd } = opzet();
  vooruit.vraag(DELFT_CAMPUS);
  await wacht(vooruit);
  expect(vooruit.vraag(ROTTERDAM)).toBe(false);
  expect(opgeruimd).toEqual(['DTCP']);
  await wacht(vooruit);
  expect(vooruit.neem()?.code).toBe('RTD');
  vooruit.opruimen();
  expect(opgeruimd).toEqual(['DTCP']);
});

test('een kaart die te laat komt, telt niet meer', async () => {
  const klaar: Record<string, (kaart: Stationsgegevens) => void> = {};
  const { vooruit } = opzet(({ code }) => new Promise((los) => (klaar[code] = los)));
  vooruit.vraag(DELFT_CAMPUS);
  vooruit.vraag(ROTTERDAM);
  klaar.DTCP!(kaart('DTCP'));
  await wacht(vooruit);
  expect(vooruit.klaar()).toBeNull();
  klaar.RTD!(kaart('RTD'));
  await wacht(vooruit);
  expect(vooruit.klaar()?.code).toBe('RTD');
});

test('zonder kaart blijft de trein staan, en na een tijdje proberen we het opnieuw', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  let nu = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => nu);
  const { vooruit, haler } = opzet(async () => null);
  vooruit.vraag(DELFT_CAMPUS);
  await wacht(vooruit);
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(false);
  expect(haler).toHaveBeenCalledTimes(1);
  nu += 21_000;
  vooruit.vraag(DELFT_CAMPUS);
  expect(haler).toHaveBeenCalledTimes(2);
});

test('stap je weer uit, dan gaat het klaargezette station na even weg; stap je weer in, dan komt het terug', async () => {
  let nu = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => nu);
  const { vooruit, haler, opgeruimd } = opzet();
  vooruit.vraag(DELFT_CAMPUS);
  await wacht(vooruit);
  const speel = (ms: number) => {
    for (const eind = nu + ms; nu < eind; ) [nu] = [nu + 100, vooruit.ververs(false)];
  };
  speel(4000);
  expect(vooruit.klaar()?.code).toBe('DTCP');
  speel(2000);
  expect(vooruit.klaar()).toBeNull();
  expect(opgeruimd).toEqual(['DTCP']);
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(false);
  await wacht(vooruit);
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(true);
  expect(haler).toHaveBeenCalledTimes(2);
});

test('onderweg blijft het volgende station staan, hoe lang de rit ook duurt', async () => {
  let nu = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => nu);
  const { vooruit } = opzet();
  vooruit.vraag(DELFT_CAMPUS);
  await wacht(vooruit);
  for (let i = 0; i < 100; i++) {
    nu += 4000;
    vooruit.ververs(true);
  }
  expect(vooruit.klaar()?.code).toBe('DTCP');
});

test('na een tijd op de achtergrond staat het volgende station er nog; stap je echt uit, dan gaat het weg', async () => {
  const { vooruit, haler, opgeruimd } = opzet();
  vooruit.vraag(DELFT_CAMPUS);
  await wacht(vooruit);
  let nu = performance.now() + 9 * 60_000;
  vi.spyOn(performance, 'now').mockImplementation(() => nu);
  vooruit.ververs(false);
  expect(vooruit.vraag(DELFT_CAMPUS)).toBe(true);
  expect(haler).toHaveBeenCalledTimes(1);
  for (let i = 0; i < 60; i++, nu += 100) vooruit.ververs(false);
  expect(opgeruimd).toEqual(['DTCP']);
});
