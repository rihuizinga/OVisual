import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Stand } from '../../wereld/typen';
import { maakDelft, MIDDAG, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { KEUZES } from '../hulp/politie/zinnen';
import { maakReizigers, type Reizigers } from '../index';
import { stap, ver } from '../plek/meten';

const STAP_S = 0.1;
let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
let gestolen: string | null = null;
let heeft = true;
const berichten: string[] = [];

beforeEach(() => {
  zetKlok(MIDDAG);
  [gestolen, heeft] = [null, true];
  berichten.length = 0;
});
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** In de hal, met een fiets aan de hand. */
function begin(rustig = false): Stand {
  delft = maakDelft(4);
  const { station, navigatie } = delft;
  const ik = { ...stap(station.informatie!.loket, -9), hoek: 0 };
  const fiets = {
    gestolen: () => gestolen, heeft: () => heeft, teruggeven: () => void (gestolen = null), kijkt: () => 0,
    bijBericht: (tekst: string) => void berichten.push(tekst),
  };
  reizigers = maakReizigers({ station, navigatie, ik, toeval: maakGemengdToeval(4), rustig, fiets });
  return ik;
}

/** Speelt tot `klaar`, hooguit zoveel seconden. Geeft hoe lang het duurde. */
async function speel(sec: number, plek: () => Stand, klaar = () => false): Promise<number> {
  for (let t = 0; t < sec; t += STAP_S) {
    if (klaar()) return t;
    delft.navigatie.werk(200);
    reizigers.ververs(STAP_S, plek());
    for (let keer = 0; keer < 4; keer++) await Promise.resolve();
  }
  return klaar() ? sec : Infinity;
}

function steel() {
  gestolen = 'a';
  reizigers.politie.bijDiefstal();
}
const ding = () => reizigers.politie.dingen()?.[0];
const vraagt = () => ding() !== undefined;
const er = () => reizigers.politie.aanwezig();
const isWeg = () => er().length === 0;
const keuzes = () => ding()!.handelingen().map(({ naam }) => naam);
const kies = (keuze: keyof typeof KEUZES) => ding()!.handelingen().find(({ id }) => id === `politie-${keuze}`)!.doe();

test('steel je een fiets, dan komen er na een poosje twee agenten aanlopen: één praat, de ander staat ernaast', async () => {
  const ik = begin();
  expect(await speel(20, () => ik, () => !isWeg())).toBe(Infinity);
  steel();
  let verst = 0;
  const duurt = await speel(50, () => ik, () => {
    for (const r of er()) verst = Math.max(verst, ver(r.loper.plek, ik));
    return vraagt();
  });
  expect(duurt).toBeGreaterThan(18);
  expect(duurt).toBeLessThan(42);
  expect(verst).toBeGreaterThan(5);
  await speel(3, () => ik);
  const [spreker, collega] = er();
  expect(ver(spreker!.loper.plek, ik)).toBeLessThan(1.9);
  expect(ver(collega!.loper.plek, ik)).toBeLessThan(3);
  expect(ver(collega!.loper.plek, ik)).toBeGreaterThan(0.6);
  expect(ver(collega!.loper.plek, spreker!.loper.plek)).toBeGreaterThan(0.6);
  expect(keuzes()).toEqual(['Fiets teruggeven', 'Ik leende hem even', 'Toch doorgaan']);
});

test.each(['teruggeven', 'geleend'] as const)('kies je %s, dan gaat de fiets terug en gaan de agenten weg', async (keuze) => {
  const ik = begin();
  steel();
  await speel(50, () => ik, vraagt);
  kies(keuze);
  expect(gestolen).toBeNull();
  expect(berichten).toEqual([KEUZES[keuze].bericht]);
  expect(ding()).toBeUndefined();
  expect(await speel(70, () => ik, isWeg)).toBeLessThan(70);
  // Daarna is alles weer gewoon.
  expect(await speel(80, () => ik, () => !isWeg())).toBe(Infinity);
});

test('ga je door, dan komen ze achter je aan; blijf je staan, dan kun je een boete betalen', async () => {
  const ik = begin();
  steel();
  await speel(50, () => ik, vraagt);
  kies('doorfietsen');
  expect(gestolen).toBe('a');
  expect(ding()).toBeUndefined();
  expect(await speel(15, () => ik, vraagt)).toBeLessThan(15);
  expect(keuzes()).toEqual(['Fiets teruggeven', 'Boete betalen', 'Toch doorgaan']);
  kies('boete');
  expect(gestolen).toBeNull();
  expect(await speel(70, () => ik, isWeg)).toBeLessThan(70);
});

test('breng je hem zelf terug, dan is het goed, ook als er nog niemand was', async () => {
  const ik = begin();
  steel();
  await speel(5, () => ik);
  gestolen = null;
  expect(await speel(50, () => ik, () => !isWeg())).toBe(Infinity);
  steel();
  await speel(50, () => ik, vraagt);
  gestolen = null;
  await speel(0.3, () => ik);
  expect(ding()).toBeUndefined();
  expect(berichten).toEqual([]);
  expect(await speel(70, () => ik, isWeg)).toBeLessThan(70);
});

test('heb je de fiets niet bij je, dan komt er niemand', async () => {
  const ik = begin();
  heeft = false;
  steel();
  expect(await speel(60, () => ik, () => !isWeg())).toBe(Infinity);
});

test('blijf je zwijgen, dan proberen ze het hooguit drie keer', async () => {
  const ik = begin();
  steel();
  let [keer, was] = [0, false];
  await speel(700, () => ik, () => {
    if (!isWeg() && !was) keer++;
    was = !isWeg();
    return false;
  });
  expect(keer).toBe(3);
  expect(isWeg()).toBe(true);
}, 60_000);

test('met weinig beweging staan ze er rustig bij, en loopt niemand', async () => {
  const ik = begin(true);
  steel();
  expect(await speel(30, () => ik, vraagt)).toBeLessThan(30);
  const plekken = er().map(({ loper }) => ({ ...loper.plek }));
  expect(plekken).toHaveLength(2);
  await speel(5, () => ik);
  er().forEach(({ loper }, i) => expect(ver(loper.plek, plekken[i]!)).toBeLessThan(0.01));
});
