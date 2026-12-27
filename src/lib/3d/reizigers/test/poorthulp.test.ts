import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Stand } from '../../wereld/typen';
import { maakDelft, MIDDAG, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { AL_GOED, KEUZES } from '../hulp/zinnen';
import { maakReizigers, type Reizigers } from '../index';
import { stap, ver } from '../plek/meten';

const STAP_S = 0.1;
/** Zo snel moet er iemand bij je zijn, vanaf het alarm. */
const OP_TIJD_S = 13;
let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
let [binnen, ingecheckt, kijkt] = [true, false, 0];
const berichten: string[] = [];

beforeEach(() => {
  zetKlok(MIDDAG);
  [binnen, ingecheckt, kijkt] = [true, false, 0];
  berichten.length = 0;
});
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** In de hal achter de poortjes, een stuk van de balie. */
function begin(rustig = false): Stand {
  delft = maakDelft(4);
  const { station, navigatie } = delft;
  const ik = { ...stap(station.informatie!.loket, -9), hoek: 0 };
  expect(navigatie.vloerBij(ik)).not.toBeNull();
  const poort = {
    ingecheckt: () => ingecheckt, checkIn: () => void (ingecheckt = true), isBinnen: () => binnen, kijkt: () => kijkt,
    piep: vi.fn(), bijBericht: (tekst: string) => void berichten.push(tekst),
  };
  reizigers = maakReizigers({ station, navigatie, ik, toeval: maakGemengdToeval(4), rustig, poort });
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

const ding = () => reizigers.hulp.dingen()?.[0];
const vraagt = () => ding() !== undefined;
const isWeg = () => reizigers.hulp.aanwezig().length === 0;
const mens = () => reizigers.hulp.aanwezig()[0]!;

test('na het alarm loopt er iemand van de NS naar je toe, die voor je neus gaat staan en drie keuzes geeft', async () => {
  const ik = begin();
  expect(isWeg()).toBe(true);
  reizigers.hulp.bijAlarm('sprong');
  let [verst, sprong, was] = [0, 0, null as Stand | null];
  const duurt = await speel(20, () => ik, () => {
    if (isWeg()) return false;
    const nu = { ...mens().loper.plek, hoek: 0 };
    if (was) sprong = Math.max(sprong, ver(was, nu));
    [was, verst] = [nu, Math.max(verst, ver(nu, ik))];
    return vraagt();
  });
  expect(duurt).toBeLessThan(OP_TIJD_S);
  // Komt echt aanlopen, en verschijnt niet ineens naast je.
  expect(verst).toBeGreaterThan(5);
  expect(sprong).toBeLessThan(0.5);
  const { x, z } = mens().loper.plek;
  expect(Math.hypot(x - ik.x, z - ik.z)).toBeGreaterThan(0.58);
  expect(z).toBeLessThan(ik.z);
  expect(ding()!.handelingen().map(({ naam }) => naam)).toEqual(['Alsnog inchecken', 'Kaartje kopen', 'Boete betalen']);
});

test.each(['inchecken', 'kaartje', 'boete'] as const)('kies je %s, dan is het opgelost en gaat de medewerker weer weg', async (keuze) => {
  const ik = begin();
  reizigers.hulp.bijAlarm('glippen');
  await speel(20, () => ik, vraagt);
  expect(reizigers.hulp.verdacht()).toBe(true);
  ding()!.handelingen().find(({ id }) => id === `poorthulp-${keuze}`)!.doe();
  expect(berichten).toEqual([KEUZES[keuze].bericht]);
  expect(ingecheckt).toBe(true);
  expect(reizigers.hulp.verdacht()).toBe(false);
  expect(ding()).toBeUndefined();
  expect(await speel(60, () => ik, isWeg)).toBeLessThan(60);
});

test('buiten de poortjes kun je niet alsnog inchecken', async () => {
  binnen = false;
  const ik = begin();
  reizigers.hulp.bijAlarm('sprong');
  await speel(20, () => ik, vraagt);
  expect(ding()!.handelingen()).toHaveLength(2);
});

test('loop je weg, dan loopt de medewerker mee en geeft het na een tijdje op; de conducteur weet het dan nog', async () => {
  let ik = begin();
  reizigers.hulp.bijAlarm('sprong');
  await speel(20, () => ik, vraagt);
  const route = delft.navigatie.route(ik, delft.station.plekken.find(({ id }) => id === 'ingang-noord')!, { metKaart: true })!;
  let volgende = 1;
  const ren = () => {
    const doel = route[volgende];
    if (!doel) return ik;
    const over = ver(doel, ik);
    const deel = Math.min(1, (3.5 * STAP_S) / (over || 1));
    ik = { x: ik.x + (doel.x - ik.x) * deel, y: doel.y, z: ik.z + (doel.z - ik.z) * deel, hoek: 0 };
    if (deel === 1) volgende++;
    return ik;
  };
  const hier = { ...mens().loper.plek };
  await speel(6, ren);
  expect(ding()).toBeUndefined();
  expect(ver(mens().loper.plek, hier)).toBeGreaterThan(4);
  expect(await speel(120, () => (isWeg() ? ik : ren()), isWeg)).toBeLessThan(120);
  expect(reizigers.hulp.verdacht()).toBe(true);
});

test('check je intussen zelf in, dan is het goed', async () => {
  const ik = begin();
  reizigers.hulp.bijAlarm('sprong');
  await speel(3, () => ik);
  ingecheckt = true;
  await speel(1, () => ik);
  expect(ding()).toBeUndefined();
  expect(reizigers.hulp.verdacht()).toBe(false);
  expect(AL_GOED).toContain('ingecheckt');
  expect(await speel(60, () => ik, isWeg)).toBeLessThan(60);
});

test('met weinig beweging staat de medewerker rustig voor je, en loopt niemand', async () => {
  const ik = begin(true);
  reizigers.hulp.bijAlarm('sprong');
  expect(await speel(5, () => ik, vraagt)).toBeLessThan(5);
  const plek = { ...mens().loper.plek };
  await speel(5, () => ik);
  expect(ver(mens().loper.plek, plek)).toBeLessThan(0.01);
});
