import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakGeluid, type Geluid } from '../maakGeluid';
import { maakNepAudio } from '../nepAudio';
import { leesPak, schrijfPak } from './pak';
import { maakSamenspraak } from './samenspraak';
import { plaatsStem } from './sprekers';
import { maakStemmen, stemVan } from './stemmen';

const HIER = { x: 0, y: 0, z: 0 };
const MOND = { x: 1, y: 1.6, z: -1 };
const [EEN, TWEE] = ['Hoeveel verdiepingen?', 'Vier. Met de wasmachine.'];
const pak = () => schrijfPak([{ tekst: EEN, duur: 2, klank: Uint8Array.of(1, 2, 3) }, { tekst: TWEE, duur: 3, klank: Uint8Array.of(9) }]);
const [ANNA, BAS] = [{ id: 'Anna', bank: 'hoog' }, { id: 'Bas', bank: 'laag' }] as const;

let nep: ReturnType<typeof maakNepAudio>;
let geluid: Geluid;
const haal = vi.fn(async (adres: string) => (adres.includes('trap') ? pak().buffer : null));
beforeEach(() => {
  nep = maakNepAudio();
  geluid = maakGeluid({ maakContext: () => nep.ctx, stemmen: maakStemmen(haal) });
  geluid.start();
});
afterEach(() => geluid.opruimen());

const speel = (sec: number, plek = HIER) => {
  for (let t = 0; t < sec; t += 0.05) {
    nep.verder(0.05);
    geluid.ververs(0.05, plek, 0);
  }
};
const evenWachten = () => new Promise((klaar) => setTimeout(klaar));

test('een pak geeft precies de zinnen terug die erin gingen', () => {
  const gelezen = leesPak(pak().buffer)!;
  expect([...new Uint8Array(gelezen.zoek(EEN)!.klank)]).toEqual([1, 2, 3]);
  expect(gelezen.zoek(TWEE)).toMatchObject({ duur: 3 });
  // Is de tekst veranderd, dan past de opname niet meer.
  expect(gelezen.zoek('Vier. Met de droger.')).toBeNull();
  expect(leesPak(new TextEncoder().encode('<!doctype html><title>404</title>').buffer)).toBeNull();
});

test('iedereen heeft een vaste stem die bij de leeftijd past', () => {
  expect(stemVan({ id: 7 })).toEqual(stemVan({ id: 7 }));
  expect(stemVan({ id: 7, leeftijd: 'kind' }).bank).toBe('hoog');
  expect(stemVan({ id: 7, leeftijd: 'kind' }).tempo).toBeGreaterThan(stemVan({ id: 7, leeftijd: 'oud' }).tempo);
  expect(new Set(Array.from({ length: 30 }, (_, id) => stemVan({ id }).tempo.toFixed(3))).size).toBeGreaterThan(20);
});

test('een stem wordt met de afstand onverstaanbaar en dan stil', () => {
  const [vlakbij, verder, ver] = [2, 9, 17].map((x) => plaatsStem({ plek: HIER, hoek: 0 }, { x, y: 1.6, z: 0 }));
  expect(vlakbij!.helderHz).toBeGreaterThan(8000);
  expect(verder!.helderHz).toBeLessThan(500);
  expect(verder!.volume).toBeGreaterThan(0);
  expect(ver!.volume).toBe(0);
});

test('zegt een ingesproken zin, met de duur voor het spreekwolkje, en stopt meteen', async () => {
  expect(await geluid.laadGesprek('trap', ANNA)).toBe(true);
  const gezegd = geluid.zeg(EEN, ANNA, MOND, 'trap');
  expect(gezegd.duur).toBeCloseTo(2 / stemVan(ANNA).tempo);
  await evenWachten();
  speel(0.5);
  expect(geluid.bezig()).toMatchObject({ stemmen: 1, kort: 0 });
  gezegd.stop();
  expect(geluid.bezig().stemmen).toBe(0);
  expect(nep.bronnen.at(-1)!.eind).toBeLessThan(1);
});

test('zonder opname blijven het babbelklanken', async () => {
  expect(await geluid.laadGesprek('onbekend', ANNA)).toBe(false);
  expect(geluid.zeg(EEN, ANNA, MOND, 'onbekend').duur).toBeNull();
  speel(0.9);
  expect(geluid.bezig()).toMatchObject({ stemmen: 0, kort: 1 });
});

test('afbreken voordat de zin is uitgepakt, geeft geen geluid', async () => {
  await geluid.laadGesprek('trap', ANNA);
  geluid.zeg(EEN, ANNA, MOND, 'trap').stop();
  await evenWachten();
  expect(geluid.bezig().stemmen).toBe(0);
});

test('twee praters wisselen elkaar af in het tempo van hun stem', async () => {
  const regels: (string | null)[] = [];
  const praat = maakSamenspraak(geluid, { id: 'trap', regels: [EEN, TWEE] }, [{ ...ANNA, mond: MOND }, { ...BAS, mond: MOND }],
    (regel) => regels.push(regel && `${regel.wie}: ${regel.tekst}`));
  await evenWachten();
  let sec = 0;
  while (praat.ververs(0.05)) sec += 0.05;
  expect(regels).toEqual([`0: ${EEN}`, `1: ${TWEE}`, null]);
  expect(sec).toBeCloseTo(2 / stemVan(ANNA).tempo + 3 / stemVan(BAS).tempo + 0.9, 0);
});
