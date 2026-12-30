import * as THREE from 'three';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Stand } from '../../wereld/typen';
import { maakDelft, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { ver } from '../plek/meten';
import { maakReizigers, type Praatstand, type Reizigers } from '../index';

let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
let gesprek: Praatstand | null = null;

beforeAll(async () => void (await teksten.laadGesprekken()), 60_000);
beforeEach(() => localStorage.clear());
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  gesprek = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const hal = () => delft.station.gemeente!;
/** Bij de zuilen, waar je de hele hal in kijkt. */
const bijZuil = (): Stand => {
  const { sta } = delft.station.bedienbaar!.find(({ id }) => id === 'gemeente-zuil-1')!;
  return (sta as () => Stand)();
};
const medewerkers = () => reizigers.personeel().filter(({ dienst }) => dienst === 'gemeente');
const bezoekers = () => reizigers.mensen().filter(({ reisdoel }) => reisdoel === 'gemeente');

/** De inrichting komt in hapjes; hier meteen, of juist niet. */
function begin({ tijd = '2026-12-28T11:00:00+01:00', rustig = false, staatEr = true, zaad = 4 } = {}) {
  zetKlok(tijd);
  delft = maakDelft(4);
  const { station, navigatie } = delft;
  station.gemeente!.staatEr = () => staatEr;
  // Je kijkt de hal in; op straat, achter je, komt en gaat iedereen.
  const [ik, { zit }] = [bijZuil(), station.gemeente!.balies[2]!];
  const camera = new THREE.PerspectiveCamera(60, 0.5, 0.1, 500);
  camera.position.set(ik.x, 0.6, ik.z);
  camera.lookAt(zit.x, 0, zit.z);
  reizigers = maakReizigers({ station, navigatie, camera, ik, toeval: maakGemengdToeval(zaad), teksten, rustig });
  reizigers.praat!.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: vi.fn(), bijBericht: vi.fn() });
}

async function speel(sec: number, ik: Stand, elk = () => {}) {
  for (let t = 0; t < sec; t += 0.1) {
    delft.navigatie.werk(200);
    reizigers.ververs(0.1, ik);
    elk();
    await Promise.resolve().then(() => {}).then(() => {});
  }
}

test('op een werkdag zitten er vier mensen achter een balie en staat er een bij de ontvangst', async () => {
  begin();
  await speel(1, bijZuil());
  expect(medewerkers()).toHaveLength(5);
  hal().balies.forEach(({ zit }, i) => expect(ver(medewerkers()[i]!.houding, zit)).toBeLessThan(0.01));
  expect(medewerkers().map(({ houding }) => houding.zit ?? false)).toEqual([true, true, true, true, false]);
  // Ze zitten met hun gezicht naar de stoelen ervoor.
  for (const { nummer, zit, stoelen } of hal().balies) {
    for (const id of stoelen) {
      const stoel = delft.station.zitplekken.find((een) => een.id === id)!;
      const [dx, dz] = [stoel.x - zit.x, stoel.z - zit.z];
      const recht = (Math.sin(zit.hoek) * dx - Math.cos(zit.hoek) * dz) / Math.hypot(dx, dz);
      expect(recht, `balie ${nummer}`).toBeGreaterThan(0.9);
    }
  }
});

test.each([['2026-12-28T20:00:00+01:00', true], ['2026-12-27T11:00:00+01:00', true], ['2026-12-28T11:00:00+01:00', false]])(
  'er is niemand in de avond, op zondag, of zolang de hal er nog niet staat (%s)', async (tijd, staatEr) => {
    begin({ tijd, staatEr });
    await speel(5, bijZuil());
    expect([medewerkers(), bezoekers()]).toEqual([[], []]);
  });

test('bezoekers wachten op een blauwe bank, gaan naar een vrije balie en daarna naar buiten', async () => {
  begin();
  const [stappen, fout] = [new Map<number, Set<string>>(), new Set<string>()];
  let [meest, geholpen, weg] = [0, 0, 0];
  await speel(1, bijZuil());
  expect(bezoekers().length).toBeGreaterThan(1);
  await speel(420, bijZuil(), () => {
    const er = bezoekers();
    meest = Math.max(meest, er.length);
    for (const { wie, stap: nu, mislukt, fase, zit, houding } of er) {
      const al = stappen.get(wie) ?? stappen.set(wie, new Set()).get(wie)!;
      if (nu) al.add(nu.naam);
      if (mislukt > 1) fout.add(`${wie} vindt de weg niet naar ${nu?.zitje?.id ?? nu?.naam}`);
      if (fase === 'is er' && zit === 1 && ver(houding, nu!.zitje!) > 0.05) fout.add(`${wie} zit naast de stoel`);
    }
    const stoelen = er.flatMap(({ stap: nu }) => nu?.zitje?.id ?? []);
    if (new Set(stoelen).size < stoelen.length) fout.add('twee op een stoel');
    const balies = stoelen.filter((id) => id.startsWith('gemeente-balie-')).map((id) => id.split('-')[2]);
    if (new Set(balies).size < balies.length) fout.add('twee aan een balie');
    medewerkers().slice(0, 4).forEach(({ balie, houding }) => void (balie!.bezet && houding.balie?.op === 1 && geholpen++));
  });
  for (const al of stappen.values()) if (al.has('zit aan een balie van de gemeente') && al.has('gaat naar buiten')) weg++;
  expect([...fout]).toEqual([]);
  expect(meest).toBeLessThanOrEqual(4);
  expect(geholpen).toBeGreaterThan(100);
  expect(weg).toBeGreaterThan(1);
}, 240_000);

test.each([0, 4])('medewerker %i helpt je, en vraagt nooit om echte gegevens', async (welke) => {
  begin();
  await speel(1, bijZuil());
  const r = medewerkers()[welke]!;
  const ik = r.balie!.loket;
  const zoek = () => reizigers.praat!.dingen(ik).find(({ id }) => id === `reiziger-${r.wie}`);
  for (let i = 0; i < 240 && !zoek(); i++) await speel(0.5, ik);
  const ding = zoek()!;
  expect(ding.naam).toBe('Medewerker gemeente');
  const [sta, plek] = [ding.sta!(), ding.plek()];
  expect(Math.hypot(sta.x - plek.x, sta.z - plek.z)).toBeLessThan(ding.bereik);
  ding.handelingen()[0]!.doe();
  await vi.waitFor(() => expect(gesprek).not.toBeNull());
  await speel(1, ik);
  expect(gesprek!.keuzes.length).toBeGreaterThan(1);
  expect(Math.abs(r.houding.blik ?? 0)).toBeLessThan(0.3);
}, 120_000);

test('je wordt geroepen naar een balie waar iemand zit en waar geen ander meer aanschuift', async () => {
  begin();
  await speel(1, bijZuil());
  const { balies } = hal();
  hal().jouwBeurt = () => ({ balie: balies[1]!.nummer, praat: false });
  await speel(20, bijZuil());
  await speel(60, bijZuil(), () => {
    expect(bezoekers().some(({ stap: nu, zit }) => zit === 1 && balies[1]!.stoelen.includes(nu?.zitje?.id ?? ''))).toBe(false);
  });
  await speel(1, balies[1]!.loket);
  expect(medewerkers()[1]!.houding.balie!.op).toBe(1);
}, 120_000);

test('met weinig beweging blijft iedereen zitten', async () => {
  begin({ rustig: true });
  await speel(2, bijZuil());
  const waar = () => bezoekers().map(({ houding: { x, z } }) => [x, z]);
  const eerst = waar();
  expect(eerst.length).toBeGreaterThan(0);
  await speel(20, bijZuil());
  expect(waar().slice(0, eerst.length)).toEqual(eerst);
});

test('zit je aan de balie, dan kun je de medewerker tegenover je aanspreken', async () => {
  // Een trekking met genoeg rust: hoe druk het aan de balies is, verschilt per keer.
  begin({ zaad: 5 });
  let vrij = 0;
  for (const [i, { stoelen }] of hal().balies.entries()) {
    for (const id of stoelen) {
      const stoel = delft.station.zitplekken.find((een) => een.id === id)!;
      await speel(0.2, stoel);
      // Is er al een andere bezoeker, dan wacht je even.
      if (medewerkers()[i]!.balie!.bezet) continue;
      vrij++;
      const dingen = reizigers.praat!.dingen(stoel, true);
      expect(dingen.map(({ id: wie }) => wie)).toEqual([`reiziger-${medewerkers()[i]!.wie}`]);
      expect(dingen[0]!.zittend).toBe(true);
    }
  }
  expect(vrij).toBeGreaterThan(3);
});
