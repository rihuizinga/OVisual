import { expect, test } from 'vitest';
import { euro } from '@/lib/winkel/geld';
import { product } from '@/lib/winkel/producten';
import { maakTas } from '@/lib/winkel/tas';
import type { Plaats } from '../../../../wereld/typen';
import { marktHindernissen } from '../hindernissen';
import { NOORDKANT } from '../terras/maten';
import { prijsVan, teKoop, VAKKEN } from './aanbod';
import { reiktAan } from './aanreiken';
import { maakMarktkopen, MARKT_SLUIT, toonbankVan } from './kopen';
import { verkoopplekken } from './verkoopplekken';

const MIDDEN = NOORDKANT.PLEK;
const DONDERDAG = Date.parse('2026-07-02T10:00:00Z');
const plekken = verkoopplekken(MIDDEN);
const kraamMet = (soort: string) => plekken.find((plek) => plek.soort === soort)!;

function opDeMarkt(soort: string, begin = DONDERDAG) {
  const [tas, gezegd] = [maakTas(), [] as string[]];
  const markt = maakMarktkopen({ tas, neemAfval: () => {}, bijMelding: (tekst) => void gezegd.push(tekst) });
  const plek = kraamMet(soort);
  const { x, z, hoek } = toonbankVan(plek);
  let ik: Plaats = { x: x - Math.sin(hoek) * 0.42, y: 0, z: z + Math.cos(hoek) * 0.42 };
  let nu = begin;
  const wacht = (sec: number) => {
    for (let i = 0; i < sec * 10; i++) markt.ververs(MIDDEN, ik, 0.1, (nu += 100));
  };
  const toonbank = () => markt.bedienbaar().find(({ id }) => id === `kraam-${plek.nummer}-kassa-0`);
  const kan = () => toonbank()?.handelingen() ?? [];
  const doe = (id: string, sec = 1) => {
    kan().find((een) => een.id === id)!.doe();
    wacht(sec);
  };
  const betaal = () => {
    doe('afrekenen');
    for (const knop of ['tas-nee', 'pas']) if (kan().some(({ id }) => id === knop)) doe(knop, 3);
  };
  wacht(1);
  return {
    markt, tas, gezegd, plek, wacht, toonbank, kan, doe, betaal,
    loopNaar: (plaats: Plaats) => void (ik = plaats), zetKlok: (tijd: string) => void (nu = Date.parse(tijd)),
    inTas: () => tas.inhoud().dingen.map(({ product: id }) => id),
  };
}

test('op donderdag koop je een stroopwafel, en de verkoper reikt hem aan', () => {
  const { toonbank, kan, doe, betaal, wacht, inTas, plek } = opDeMarkt('brood');
  expect(toonbank()!.naam).toBe('Broodkraam');
  while (!kan().some(({ id }) => id === 'bestel-stroopwafel')) doe('meer');
  doe('bestel-stroopwafel');
  expect(reiktAan(plek.nummer)).toBe(false);
  betaal();
  wacht(5);
  expect(reiktAan(plek.nummer)).toBe(true);
  expect(inTas()).toEqual([]);
  doe('pak');
  expect(inTas()).toEqual(['stroopwafel']);
  expect(reiktAan(plek.nummer)).toBe(false);
});

test('op het kaartje staat wat je betaalt', () => {
  for (const soort of ['groente', 'kaas', 'brood'] as const) {
    const { kan, doe } = opDeMarkt(soort);
    const knoppen = new Set<string>();
    for (let i = 0; i < 4; i++) {
      kan().forEach(({ naam }) => knoppen.add(naam.toLowerCase()));
      if (kan().some(({ id }) => id === 'meer')) doe('meer');
    }
    for (const vak of VAKKEN[soort]) expect(knoppen).toContain(`${product(vak.waar as string).naam}, ${euro(prijsVan(vak))}`);
  }
});

test('op vrijdag en in een andere stad kun je niets kopen', () => {
  expect(opDeMarkt('kaas', Date.parse('2026-07-03T10:00:00Z')).toonbank()).toBeUndefined();
  const markt = maakMarktkopen({ tas: maakTas(), neemAfval: () => {}, bijMelding: () => {} });
  markt.ververs({ lat: 52.09, lng: 5.11 }, toonbankVan(kraamMet('kaas')), 0.1, DONDERDAG);
  expect(markt.bedienbaar()).toEqual([]);
});

test('was er geen markt toen je kwam, dan staan er ook geen kramen als het negen uur wordt', () => {
  const { toonbank, zetKlok, wacht, markt } = opDeMarkt('kaas', Date.parse('2026-07-02T06:50:00Z'));
  const vroeg = markt.hindernissen().length;
  zetKlok('2026-07-02T07:10:00Z');
  wacht(2);
  expect(toonbank()).toBeUndefined();
  // De camera blijft op marktdag ook buiten de zeven rijen kramen, en nog na sluitingstijd.
  const dag = opDeMarkt('kaas');
  expect(dag.markt.hindernissen()).toHaveLength(vroeg + 7);
  dag.zetKlok('2026-07-02T16:00:00Z');
  dag.wacht(2);
  expect(dag.markt.hindernissen()).toHaveLength(vroeg + 7);
});

test('aan kleding zit geen kassa, want kopen kan daar nog niet', () => {
  expect(teKoop('stof')).toEqual([]);
  expect(opDeMarkt('stof').toonbank()).toBeUndefined();
});

test('sluit de markt terwijl je op je kaas wacht, dan krijg je die nog mee', () => {
  const { doe, betaal, wacht, inTas, gezegd, toonbank, zetKlok, kan } = opDeMarkt('kaas');
  doe('bestel-jonge-kaas');
  betaal();
  expect(inTas()).toEqual([]);
  zetKlok('2026-07-02T15:00:00Z');
  wacht(2);
  expect(inTas()).toEqual(['jonge-kaas']);
  expect(gezegd).toContain(MARKT_SLUIT);
  expect(kan()).toEqual([]);
  expect(toonbank()!.reden!()).toBe('De kraam is dicht');
});

test('loop je zonder te betalen weg, dan heb je niets', () => {
  const { doe, wacht, loopNaar, inTas, markt } = opDeMarkt('groente');
  doe('bestel-appel');
  loopNaar({ x: 200, y: 0, z: 200 });
  wacht(1);
  expect(inTas()).toEqual([]);
  expect(markt.bedienbaar()).toEqual([]);
});

test('voor elke kraam kun je staan zonder iets te raken', () => {
  const vakken = marktHindernissen(MIDDEN, DONDERDAG);
  const naarLijn = (px: number, pz: number, [ax, az]: readonly number[], [bx, bz]: readonly number[]) => {
    const [dx, dz] = [bx! - ax!, bz! - az!];
    const t = Math.min(1, Math.max(0, ((px - ax!) * dx + (pz - az!) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(px - ax! - t * dx, pz - az! - t * dz);
  };
  for (const plek of plekken) {
    const { x, z, hoek } = toonbankVan(plek);
    const [px, pz] = [x - Math.sin(hoek) * 0.42, z + Math.cos(hoek) * 0.42];
    for (const { vlak } of vakken) {
      vlak.forEach((punt, i) => expect(naarLijn(px, pz, punt, vlak[(i + 1) % vlak.length]!)).toBeGreaterThan(0.36));
    }
  }
});
