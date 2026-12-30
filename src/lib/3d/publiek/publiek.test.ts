import { expect, test } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { klapmomenten, maakKlapper } from './klappen';
import { maakPubliek } from './publiek';
import type { Slot, Toehoorder } from './typen';

const STAP_S = 0.05;
const PLEK = { x: 0, y: 0, z: 0 };

/** Een nagemaakte zaal: `aantal` mensen die meteen luisteren. */
function maakProef(aantal: number, kanKlappen = true) {
  let [speelt, slot, nr, slecht]: [boolean, Slot | null, number, boolean] = [false, null, 0, false];
  const [weg, geklapt, gezegd, standen]: [number[], number[], string[], Map<number, number | null>] = [[], [], [], new Map()];
  const roep = (): Toehoorder[] => {
    if (nr >= aantal) return [];
    const wie = nr++;
    return [{
      wie, plek: () => ({ ...PLEK, x: wie + 1 }), kanKlappen, stand: () => 'luistert',
      toon: (_, open) => void standen.set(wie, open), laatGaan: () => void weg.push(wie),
    }];
  };
  const publiek = maakPubliek({
    optreden: { plek: PLEK, speelt: () => speelt, slot: () => slot, slecht: () => slecht },
    zaal: { roep, zeg: (_, tekst) => void gezegd.push(tekst) },
    plekken: [], klank: (wie) => void geklapt.push(wie), toeval: maakGemengdToeval(3),
  });
  return {
    publiek, weg, geklapt, gezegd, standen,
    speel: (aan: boolean) => void (speelt = aan),
    speelSlecht: (aan: boolean) => void (slecht = aan),
    sluit(hoe: Slot['hoe'] = 'vol') {
      [speelt, slot] = [false, { nr: (slot?.nr ?? 0) + 1, hoe }];
    },
    laat(sec: number, bij?: () => void) {
      for (let t = 0; t < sec; t += STAP_S) {
        publiek.ververs(STAP_S);
        bij?.();
      }
    },
  };
}

test('iedereen klapt in zijn eigen maat, en een voorzichtig klapje is kort', () => {
  const toeval = maakGemengdToeval(1);
  const eerste = Array.from({ length: 20 }, () => klapmomenten('vol', toeval));
  expect(new Set(eerste.map(([begin]) => begin!.toFixed(2))).size).toBeGreaterThan(15);
  for (const momenten of eerste) {
    expect(momenten.length).toBeGreaterThan(8);
    expect(momenten.at(-1)!).toBeLessThan(7.5);
    momenten.slice(1).forEach((op, i) => expect(op - momenten[i]!).toBeGreaterThan(0.2));
  }
  for (let i = 0; i < 20; i++) expect(klapmomenten('voorzichtig', toeval).length).toBeLessThanOrEqual(4);
});

test('de handen zijn dicht op het moment dat een klap klinkt, en hangen er daarna weer gewoon bij', () => {
  const klapper = maakKlapper('vol', maakGemengdToeval(5));
  let [geklapt, klaar] = [0, false];
  for (let t = 0; t < 10 && !klaar; t += 0.004) {
    const stand = klapper.ververs(0.004);
    if (stand.geklapt > geklapt) expect(stand.open).toBeLessThan(0.08);
    [geklapt, klaar] = [stand.geklapt, stand.klaar];
    if (klaar) expect(stand.open).toBeNull();
  }
  expect(klaar).toBe(true);
});

test('mensen komen luisteren, klappen na afloop en gaan dan allemaal weer verder', () => {
  const proef = maakProef(4);
  proef.speel(true);
  proef.laat(30);
  expect(proef.publiek.aantal()).toEqual({ luistert: 4, klapt: 0 });
  expect(proef.geklapt).toEqual([]);
  proef.sluit();
  let open = false;
  proef.laat(12, () => void (open ||= [...proef.standen.values()].some((stand) => stand !== null && stand > 0.5)));
  expect(open).toBe(true);
  expect(new Set(proef.geklapt).size).toBe(4);
  expect(proef.weg.sort()).toEqual([0, 1, 2, 3]);
  expect(proef.publiek.aantal().luistert).toBe(0);
});

test('één persoon klinkt als één persoon, en zonder mensen blijft het stil', () => {
  const [een, leeg] = [maakProef(1), maakProef(0)];
  for (const proef of [een, leeg]) {
    proef.speel(true);
    proef.laat(20);
    proef.sluit();
    proef.laat(12);
  }
  expect(new Set(een.geklapt)).toEqual(new Set([0]));
  expect(een.geklapt.length).toBeLessThan(30);
  expect(leeg.geklapt).toEqual([]);
  expect(leeg.gezegd).toEqual([]);
});

test('halverwege stoppen geeft hooguit een paar klapjes van twee mensen, zonder compliment', () => {
  const proef = maakProef(5);
  proef.speel(true);
  proef.laat(40);
  proef.sluit('voorzichtig');
  proef.laat(12);
  expect(new Set(proef.geklapt).size).toBeLessThanOrEqual(2);
  expect(proef.geklapt.length).toBeLessThanOrEqual(8);
  expect(proef.gezegd).toEqual([]);
  expect(proef.weg).toHaveLength(5);
});

test('niemand blijft eindeloos staan, ook als de muziek doorgaat of zomaar stopt', () => {
  const [door, stopt] = [maakProef(3), maakProef(3)];
  door.speel(true);
  door.laat(140);
  expect(door.weg).toHaveLength(3);
  stopt.speel(true);
  stopt.laat(20);
  stopt.speel(false);
  stopt.laat(8);
  expect(stopt.weg).toHaveLength(3);
  expect(stopt.geklapt).toEqual([]);
});

test('wie zijn handen vol heeft, luistert wel en klapt niet', () => {
  const proef = maakProef(2, false);
  proef.speel(true);
  proef.laat(15);
  proef.sluit();
  proef.laat(12);
  expect(proef.geklapt).toEqual([]);
  expect(proef.weg).toHaveLength(2);
});

test('bij veel fouten moppert de een na de ander en loopt weg, en komt er niemand bij', () => {
  const proef = maakProef(6);
  proef.speel(true);
  proef.laat(9);
  const luisterden = proef.publiek.aantal().luistert;
  expect(luisterden).toBeGreaterThan(1);
  proef.speelSlecht(true);
  proef.laat(3);
  expect(proef.weg.length).toBeLessThan(luisterden);
  proef.laat(20);
  expect(proef.weg).toHaveLength(luisterden);
  expect(proef.gezegd).toHaveLength(luisterden);
  expect(proef.geklapt).toEqual([]);
});
