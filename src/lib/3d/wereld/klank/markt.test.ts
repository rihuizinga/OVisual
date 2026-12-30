import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import type { Orgelbron } from '@/lib/3d/geluid/typen';
import { terrasdrukte } from '@/lib/3d/omgeving/bijzonder/markt/terras/drukte';
import { maakDuiven } from '@/lib/3d/omgeving/bijzonder/markt/leven/duiven';
import { PLEKKEN } from '@/lib/3d/omgeving/bijzonder/markt/leven/duifstand';
import { MIDDEN_MARKT } from '@/lib/3d/omgeving/bijzonder/markt/neerzetten';
import { zetMarktklank } from './markt';
import type { Straatklank } from './straat';

const DELFT = { lat: 52.0066, lng: 4.3566 };
afterEach(() => void vi.useRealTimers());

function proef(midden: { lat: number; lng: number }) {
  const [wegToren, wegOrgel] = [vi.fn<() => undefined>(), vi.fn<() => undefined>()];
  const [voegTorenToe, voegOrgelToe] = [vi.fn(() => wegToren), vi.fn<(orgel: Orgelbron) => () => undefined>(() => wegOrgel)];
  const voegTerrasToe = vi.fn<Straatklank['voegTerrasToe']>(() => () => {});
  const voegDuivenToe = vi.fn<Straatklank['voegDuivenToe']>(() => () => {});
  const duivenVliegenOp = vi.fn<Straatklank['duivenVliegenOp']>();
  const klank = zetMarktklank({ voegTorenToe, voegOrgelToe, voegTerrasToe, voegDuivenToe, duivenVliegenOp }, midden);
  return { voegTorenToe, voegOrgelToe, voegTerrasToe, voegDuivenToe, duivenVliegenOp, wegToren, wegOrgel, klank };
}

test('bij station Delft klinken de kerk en het orgel, en je kunt ze weer weghalen', () => {
  const { voegTorenToe, voegOrgelToe, wegToren, wegOrgel, klank } = proef(DELFT);
  expect([voegTorenToe.mock.calls.length, voegOrgelToe.mock.calls.length]).toEqual([1, 1]);
  klank!.opruimen();
  expect([wegToren.mock.calls.length, wegOrgel.mock.calls.length]).toEqual([1, 1]);
});

test('bij een ander station klinkt er niets van de Markt', () => {
  expect(proef({ lat: 52.09, lng: 5.11 }).voegOrgelToe).not.toHaveBeenCalled();
});

test('het orgel speelt overdag en is om drie uur in de nacht stil', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const orgel = proef(DELFT).voegOrgelToe.mock.calls[0]![0];
  const speeltOoit = (begin: string) => Array.from({ length: 30 }, (_, i) => {
    vi.setSystemTime(Date.parse(begin) + i * 10_000);
    return orgel.speelt();
  }).some(Boolean);
  expect(speeltOoit('2026-07-04T12:00:00Z')).toBe(true);
  expect(speeltOoit('2026-07-04T01:00:00Z')).toBe(false);
});

test('op een terras klinken mensen overdag, en niet in de nacht of in de regen', () => {
  const op = (tijd: string, nat = 0) => terrasdrukte(Date.parse(tijd), nat);
  expect(op('2026-07-04T17:00:00Z')).toBeGreaterThan(op('2026-07-04T08:30:00Z'));
  expect(op('2026-01-10T18:00:00Z')).toBeLessThan(op('2026-07-04T17:00:00Z'));
  expect([op('2026-07-04T01:00:00Z'), op('2026-07-04T17:00:00Z', 1)]).toEqual([0, 0]);
  const { klank, voegTerrasToe } = proef(DELFT);
  klank!.ververs(Date.parse('2026-07-04T17:00:00Z'));
  // Vijf op de Markt en twee op de Beestenmarkt.
  expect(voegTerrasToe.mock.calls.map(([, mensen]) => mensen())).toEqual(Array(7).fill(7));
});

test('je hoort vleugels waar de duiven zaten, één keer per groepje dat opvliegt', () => {
  const duiven = maakDuiven(new THREE.MeshBasicMaterial(), { value: 0 }, () => 100);
  duiven.zet(MIDDEN_MARKT.PLEK);
  const { klank, voegDuivenToe, duivenVliegenOp } = proef(MIDDEN_MARKT.PLEK);
  const [x, z] = PLEKKEN[0]!;
  const loop = (naar: number) => {
    duiven.ververs({ x: naar, z }, 0, 0);
    klank!.ververs();
  };
  loop(x + 20);
  expect(voegDuivenToe.mock.calls.every(([, aanwezig]) => aanwezig!())).toBe(true);
  expect(duivenVliegenOp).not.toHaveBeenCalled();
  loop(x + 1);
  loop(x + 1);
  expect(duivenVliegenOp).toHaveBeenCalledTimes(1);
  const [waar] = duivenVliegenOp.mock.calls[0]!;
  expect(Math.hypot(waar.x - x, waar.z - z)).toBeLessThan(0.01);
  duiven.opruimen();
  expect(voegDuivenToe.mock.calls.some(([, aanwezig]) => aanwezig!())).toBe(false);
});
