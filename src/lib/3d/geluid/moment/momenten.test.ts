import { expect, test, vi } from 'vitest';
import type { Lusbron } from '../typen';
import { isAlarm, maakMomenten, vuurwerkDrukte } from './momenten';

const om = (tijd: string) => Date.parse(tijd);

test('het luchtalarm gaat alleen op de eerste maandag om twaalf uur, een minuut en 26 seconden lang', () => {
  expect(isAlarm(om('2026-12-07T12:00:10+01:00'))).toBe(true);
  expect(isAlarm(om('2026-12-07T12:01:20+01:00'))).toBe(true);
  expect(isAlarm(om('2026-12-07T12:01:40+01:00'))).toBe(false);
  expect(isAlarm(om('2026-12-14T12:00:10+01:00'))).toBe(false);
  expect(isAlarm(om('2026-07-06T12:00:10+02:00'))).toBe(true);
});

test('vuurwerk hoort bij oudejaarsavond en is het drukst na middernacht', () => {
  const [middag, avond, nacht, later] = ['2026-12-31T15:00', '2026-12-31T22:00', '2027-01-01T00:05', '2027-01-01T03:00']
    .map((tijd) => vuurwerkDrukte(om(`${tijd}:00+01:00`)));
  expect([middag, later]).toEqual([0, 0]);
  expect(nacht).toBeGreaterThan(avond!);
  expect(avond).toBeGreaterThan(0);
});

test('donder komt drie seconden per kilometer na de flits, en van heel ver niet', () => {
  const speel = vi.fn();
  const bronnen = new Set<Lusbron>();
  const voegToe = (bron: Lusbron) => {
    bronnen.add(bron);
    return () => void bronnen.delete(bron);
  };
  const momenten = maakMomenten({ speel, voegToe }, () => ({ x: 0, y: 0, z: 0 }), () => om('2026-06-10T15:00:00+02:00'));
  momenten.bliksem(1000, Math.PI / 2);
  momenten.bliksem(20_000);
  momenten.ververs(2.8);
  expect(speel).not.toHaveBeenCalled();
  momenten.ververs(0.2);
  expect(speel).toHaveBeenCalledOnce();
  expect(speel.mock.calls[0]![0]).toBe('donder');
  expect(speel.mock.calls[0]![1].x).toBeCloseTo(1000);
  momenten.ververs(100);
  expect(speel).toHaveBeenCalledOnce();
  expect([...bronnen].map(({ sterkte }) => (sterkte as () => number)())).toEqual([0, 0, 0, 0]);
  momenten.opruimen();
  expect(bronnen.size).toBe(0);
});
