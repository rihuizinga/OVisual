import * as THREE from 'three';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { NAAST_ELKAAR } from '@/lib/gesprek';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { maakGebruik, NIETS, type Gebruik, type Gebruiksstand } from '../../wereld/gebruik/maakGebruik';
import { maakZitten } from '../../wereld/gebruik/zitten';
import { maakDelft, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { maakReizigers, type Praatstand, type Reizigers } from '../index';
import type { Reiziger } from '../typen';
import { kiesZitbeeld } from './zitbeeld';

let [delft, reizigers, gebruik]: [Delft, Reizigers, Gebruik] = [null!, null!, null!];
let [stand, gesprek]: [Gebruiksstand, Praatstand | null] = [NIETS, null];
const camera = new THREE.PerspectiveCamera(62, 390 / 844, 0.1, 400);

beforeEach(() => {
  localStorage.clear();
  zetKlok('2026-12-28T08:00:00+01:00');
  delft = maakDelft(4);
  [stand, gesprek] = [NIETS, null];
  const { station, navigatie, speler } = delft;
  reizigers = maakReizigers({ station, navigatie, ik: speler.stand(), camera, toeval: maakGemengdToeval(4), teksten });
  reizigers.praat!.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: vi.fn(), bijBericht: vi.fn() });
  const zitten = maakZitten({ stoelen: () => station.zitplekken, mensen: () => reizigers.mensen(), speler, navigatie });
  gebruik = maakGebruik({
    dingen: () => [...zitten.dingen(), ...reizigers.praat!.dingen(speler.stand(), speler.stoel() !== null)],
    speler, navigatie, bijBericht: vi.fn(), tas: () => [], bijGebruik: (nieuw) => void (stand = nieuw),
    loop: () => expect.unreachable('je loopt nergens heen'),
  });
});
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  vi.useRealTimers();
});

function speel(sec: number) {
  for (let t = 0; t < sec; t += 0.1) {
    delft.wacht(0.05);
    delft.navigatie.werk(1000);
    reizigers.ververs(0.1, delft.speler.stand());
    gebruik.ververs(0.1, 0);
    const ik = delft.speler.stand();
    reizigers.praat!.kader(0.1, ik, delft.speler.stoel() && { stoel: ik, inTrein: false });
  }
}

/** Wacht tot iemand rustig zit met een lege stoel ernaast, en gaat daar zitten. */
async function gaNaast(): Promise<Reiziger> {
  const { station, speler } = delft;
  for (let i = 0; i < 3000; i++) {
    speel(0.1);
    await Promise.resolve().then(() => {}).then(() => {});
    for (const r of reizigers.mensen()) {
      if (r.zit !== 1 || r.nog < 40 || r.gezelschap || r.rit) continue;
      const vrij = station.zitplekken.find((s) => Math.abs(s.y - r.houding.y) < 0.3
        && Math.hypot(s.x - r.houding.x, s.z - r.houding.z) < 1.2 && Math.cos(s.hoek - r.houding.hoek) > 0.9
        && reizigers.mensen().every(({ houding }) => Math.hypot(s.x - houding.x, s.z - houding.z) > 0.35));
      if (!vrij) continue;
      speler.gaZitten(vrij);
      speel(0.4);
      if (stand.ding?.id === `reiziger-${r.wie}`) return r;
      speler.staOp();
    }
  }
  return expect.unreachable('niemand om naast te zitten');
}

test('zit je naast iemand, dan praten jullie zonder op te staan, en Sta op blijft bereikbaar', { timeout: 60_000 }, async () => {
  const r = await gaNaast();
  expect(stand.ding!.handelingen[0]!.naam).toBe('Praat');
  expect(stand.opstaan!.handelingen[0]!.naam).toBe('Sta op');
  const [ik, hij] = [{ ...delft.speler.stand() }, { ...r.houding }];
  gebruik.doe(stand.ding!.handelingen[0]!.id);
  await vi.dynamicImportSettled();
  speel(3);
  expect(delft.speler.bezig()).toBe('zitten');
  expect(delft.speler.stand()).toMatchObject({ x: ik.x, z: ik.z, hoek: ik.hoek });
  expect(r.zit).toBe(1);
  expect(r.houding).toMatchObject({ x: hij.x, z: hij.z, hoek: hij.hoek });
  if (gesprek) {
    expect(NAAST_ELKAAR.map(([jij]) => jij)).toContain(gesprek.jij);
    // Allebei draaien naar elkaar toe, dus elk een andere kant op.
    expect(Math.abs(r.houding.blik!)).toBeGreaterThan(0.8);
    expect(reizigers.praat!.blik(delft.speler.stand())! * r.houding.blik!).toBeLessThan(0);
  }
  gebruik.doe('opstaan');
  expect(delft.speler.bezig()).toBe('lopen');
});

const gezicht = (x: number, z: number) => ({ x, y: 1.2, z });
const IK = { x: 0, y: 0, z: 0, hoek: 0 };

test('op een bank zie je jullie allebei; in de trein of tegenover iemand kijk je door je eigen ogen', () => {
  const vrij = () => false;
  expect(kiesZitbeeld({ stoel: IK, inTrein: false }, gezicht(0.7, 0), vrij)).toMatchObject({ eigenOgen: false });
  expect(kiesZitbeeld({ stoel: IK, inTrein: true }, gezicht(0.7, 0), vrij)).toMatchObject({ eigenOgen: true });
  expect(kiesZitbeeld({ stoel: IK, inTrein: false }, gezicht(0, -1.6), vrij)).toMatchObject({ eigenOgen: true });
});

test('de camera staat nooit in of achter een wand', () => {
  for (let wand = 0.2; wand < 2.5; wand += 0.1) {
    const dicht = (x: number, _y: number, z: number) => z < -wand || x < -0.1 || x > 1.2;
    for (const inTrein of [true, false]) {
      const { plek } = kiesZitbeeld({ stoel: IK, inTrein }, gezicht(0.7, 0), dicht);
      expect(dicht(plek.x, plek.y, plek.z)).toBe(false);
    }
  }
});
