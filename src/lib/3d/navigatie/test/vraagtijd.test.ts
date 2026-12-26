import { afterEach, expect, it, vi } from 'vitest';
import type { Plaats, Vloer } from '../../wereld/typen';
import { maakNavigatie } from '../index';
import { inRand, inZijden, naarRand, perRij } from '../rand';
import { maakToeval, vierkant, vloer } from './hulp';

afterEach(() => vi.restoreAllMocks());

/** Een klok die per keer kijken een vast stukje verder loopt, zodat de uitkomst niet van de computer afhangt. */
function maakKlok() {
  let nu = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (nu += 0.02));
  return { wacht: (ms: number) => void (nu += ms), nu: () => nu };
}

const [KOLOMMEN, TEGEL_M] = [20, 6];
/** Honderden tegels straat achter elkaar; de laatste ligt pas aan het eind. */
const straat = (): Vloer[] => Array.from({ length: 400 }, (_, i) => {
  const [x, z] = [(i % KOLOMMEN) * TEGEL_M, 20 + Math.floor(i / KOLOMMEN) * TEGEL_M];
  return vloer(`stoep:${i}`, 'straat', vierkant(x, z, x + TEGEL_M, z + TEGEL_M));
});
const hal = () => vloer('hal', 'hal', vierkant(0, 0, 60, 20));
const p = (x: number, z: number): Plaats => ({ x, y: 0, z });

/** Beelden tot het antwoord, terwijl er bij elk beeld tegels bij komen. */
async function vraag(perSec: number, doel: Plaats) {
  const klok = maakKlok();
  const navigatie = maakNavigatie({ vloeren: [hal()] });
  const tegels = straat();
  let [beelden, klaar] = [0, false];
  let route: Plaats[] | null = null;
  void navigatie.vraagRoute(p(2, 2), doel).then((antwoord) => [route, klaar] = [antwoord, true]);
  while (!klaar && beelden < 5000) {
    const begin = klok.nu();
    for (const tegel of tegels.splice(0, 3)) navigatie.voegToe({ vloeren: [tegel] });
    navigatie.werk(4);
    klok.wacht(Math.max(0, 1000 / perSec - (klok.nu() - begin)));
    await Promise.resolve();
    await Promise.resolve();
    beelden++;
  }
  return { route: route as Plaats[] | null, sec: beelden / perSec, over: tegels.length };
}

it.each([60, 15, 4])('bij %s beelden per seconde krijg je antwoord terwijl de straat nog komt', async (perSec) => {
  const { route, sec, over } = await vraag(perSec, p(55, 15));
  expect(route).not.toBeNull();
  expect(over).toBeGreaterThan(100);
  expect(sec).toBeLessThan(1);
});

/** Twee stukken hal met een brug ertussen, die komt of gaat terwijl er al gezocht wordt. */
async function metBrug(verander: (navigatie: ReturnType<typeof maakNavigatie>, brug: Vloer) => () => void) {
  maakKlok();
  const stukken = [vierkant(0, 0, 20, 20), vierkant(0, 19.5, 20, 25), vierkant(30, 0, 60, 20)];
  const navigatie = maakNavigatie({ vloeren: stukken.map((vlak, i) => vloer(`stuk:${i}`, 'straat', vlak)) });
  const gebeurt = verander(navigatie, vloer('brug', 'straat', vierkant(19, 8, 31, 12)));
  let antwoord: Plaats[] | null | undefined;
  void navigatie.vraagRoute(p(2, 2), p(55, 15)).then((uit) => (antwoord = uit));
  navigatie.werk(0.1);
  gebeurt();
  for (let i = 0; i < 500; i++) navigatie.werk(4);
  await Promise.resolve();
  await Promise.resolve();
  return antwoord;
}

it('komt de enige weg erbij terwijl hij zoekt, dan vindt hij die', async () => {
  expect(await metBrug((navigatie, brug) => () => void navigatie.voegToe({ vloeren: [brug] }))).toBeTruthy();
});

it('gaat er iets weg terwijl hij zoekt, dan telt dat altijd mee', async () => {
  expect(await metBrug((navigatie, brug) => navigatie.voegToe({ vloeren: [brug] }))).toBeNull();
});

it('alleen naar de zijden in de buurt kijken geeft hetzelfde antwoord als naar de hele rand', () => {
  const toeval = maakToeval(11);
  for (let i = 0; i < 60; i++) {
    const aantal = 3 + Math.floor(toeval() * 40);
    const hoeken = Array.from({ length: aantal }, () => [toeval() * 12 - 6, Math.round(toeval() * 24 - 12) / 2] as const);
    const rand = naarRand(hoeken);
    const zijden = perRij(rand, Math.floor);
    for (let j = 0; j < 200; j++) {
      const [x, z] = [toeval() * 14 - 7, j % 5 === 0 ? Math.round(toeval() * 14 - 7) : toeval() * 14 - 7];
      expect(inZijden(zijden(Math.floor(z)), x, z)).toBe(inRand(rand, x, z));
    }
  }
});
