import { afterEach, expect, test, vi } from 'vitest';
import type { Orgelbron } from '@/lib/3d/geluid/typen';
import { zetMarktklank } from './markt';

const DELFT = { lat: 52.0066, lng: 4.3566 };
afterEach(() => void vi.useRealTimers());

function proef(midden: { lat: number; lng: number }) {
  const [wegToren, wegOrgel] = [vi.fn<() => undefined>(), vi.fn<() => undefined>()];
  const [voegTorenToe, voegOrgelToe] = [vi.fn(() => wegToren), vi.fn<(orgel: Orgelbron) => () => undefined>(() => wegOrgel)];
  return { voegTorenToe, voegOrgelToe, wegToren, wegOrgel, weg: zetMarktklank({ voegTorenToe, voegOrgelToe }, midden) };
}

test('bij station Delft klinken de kerk en het orgel, en je kunt ze weer weghalen', () => {
  const { voegTorenToe, voegOrgelToe, wegToren, wegOrgel, weg } = proef(DELFT);
  expect([voegTorenToe.mock.calls.length, voegOrgelToe.mock.calls.length]).toEqual([1, 1]);
  weg();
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
