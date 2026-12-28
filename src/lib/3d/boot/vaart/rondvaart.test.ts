import { expect, test, vi } from 'vitest';
import { laadBootzinnen, laadRondvaart } from '@/gesprekken';
import stationkaart from '@/services/omgeving/kaarten/DT.json';
import type { Plattegrond } from '@/services/ov/types';
import { STIL } from '../../wereld/bediening';
import { OPSTAAN } from '../../wereld/gebruik/zitten';
import { bouwStationsplaats } from '../../wereld/plaats/stationsplaats';
import { maakSpeler, type Speler } from '../../wereld/speler';
import type { Plaats, Stand } from '../../wereld/typen';
import { maakRondvaart } from './maakRondvaart';

vi.mock('./opvarenden', async (echt) => {
  const { Group } = await import('three');
  return { ...(await echt<typeof import('./opvarenden')>()), maakOpvarenden: () => ({ groep: new Group(), ververs() {}, opruimen() {} }) };
});

const plattegrond = stationkaart.plattegrond as unknown as Plattegrond;
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { navigatie, straat, wereld, begin } = station;
const plat = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
const JULI = Date.parse('2026-07-02T11:00:00Z');
const WEG = { x: 9999, y: 0, z: 9999 };

function maak(van: Stand = begin, nu = JULI, code = 'DT') {
  const speler = maakSpeler(van);
  const boot = maakRondvaart({
    code, midden: plattegrond.station, speler, weg: straat.weg, kijkhoek: () => speler.stand().hoek, nu,
    teksten: { laadRondvaart, laadBootzinnen },
  });
  return { speler, boot: boot! };
}

const ga = (speler: Speler) =>
  speler.ververs(0.1, STIL, 0, 1, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften });

/** Bouwt de boten en stapt in met de knop. */
async function stapIn(nu = JULI) {
  const { speler, boot } = maak(maak().boot.sta, nu);
  for (let i = 0; i < 400 && boot.dingen().length === 0; i++) boot.ververs(0.02, speler.stand(), WEG);
  boot.dingen()[0]!.handelingen().find(({ naam }) => naam === 'Vaar mee')!.doe();
  ga(speler);
  await Promise.all([laadRondvaart(), laadBootzinnen()]);
  await new Promise((klaar) => setTimeout(klaar));
  return { speler, boot };
}

test.each([['zomer', JULI], ['winter', Date.parse('2026-01-15T17:30:00Z')], ['nacht', Date.parse('2026-12-31T02:00:00Z')]])(
  'de boot vaart in de %s het hele rondje met jou op je stoel', async (_, nu) => {
    const { speler, boot } = await stapIn(nu);
    expect(boot.binnen()).toBe(true);
    const stoel = { ...speler.stand() };
    let [verst, sprong, waar] = [0, 0, 0];
    for (let t = 0; t < 740 && !boot.dingen()[0]!.handelingen().some(({ naam }) => naam === 'Nog een rondje'); t += 0.1) {
      const van = speler.stand();
      const mee = boot.ververs(0.1, van, WEG)!;
      speler.gaMee(mee.plaats, mee.draai);
      ga(speler);
      const plek = speler.stand();
      if (plat(van, plek) > sprong) waar = t;
      [verst, sprong] = [Math.max(verst, plat(plek, boot.sta)), Math.max(sprong, plat(van, plek))];
    }
    expect(verst).toBeGreaterThan(400);
    // Nergens een schok: hooguit een halve meter per tiende seconde.
    expect(sprong, String(waar)).toBeLessThan(0.5);
    expect(plat(speler.stand(), stoel)).toBeLessThan(0.05);
    boot.dingen()[0]!.handelingen().find(({ naam }) => naam === 'Stap uit')!.doe();
    expect([boot.binnen(), boot.waar(), plat(speler.stand(), boot.sta)]).toEqual([false, null, 0]);
  },
);

test('onderweg kun je altijd terug aan wal, en dan ligt de boot weer klaar', async () => {
  const { speler, boot } = await stapIn();
  for (let t = 0; t < 200; t += 0.1) {
    const mee = boot.ververs(0.1, speler.stand(), WEG)!;
    speler.gaMee(mee.plaats, mee.draai);
  }
  expect(boot.waar()).toBe('Je vaart mee met de rondvaartboot.');
  // Zittend toont de app alleen de vaste knop om op te staan; onder die naam moet uitstappen dus staan.
  expect(boot.dingen()[0]!.id).toBe(OPSTAAN);
  boot.dingen()[0]!.handelingen().find(({ naam }) => naam === 'Terug aan wal')!.doe();
  expect(speler.stand()).toMatchObject({ x: boot.sta.x, y: 0, z: boot.sta.z });
  expect(boot.ververs(0.1, speler.stand(), WEG)).toBeNull();
  expect(boot.dingen()[0]!.handelingen().map(({ naam }) => naam)).toEqual(['Vaar mee']);
});

test('alleen Delft heeft een rondvaart, en je kunt hem kiezen als bestemming', () => {
  expect(maak(begin, JULI, 'UT').boot).toBeNull();
  expect(maak().boot.bestemmingen()[0]!.bestemmingen[0]).toMatchObject({ naam: 'Rondvaart' });
});
