import { expect, test } from 'vitest';
import { ALARM_S, maakAlarm } from './alarm';

const HZ = 60;

function speel(knippert: boolean) {
  const alarm = maakAlarm();
  expect(alarm.ververs(1 / HZ)).toBeNull();
  alarm.begin(knippert);
  return Array.from({ length: (ALARM_S + 1) * HZ }, () => alarm.ververs(1 / HZ));
}

test('een alarm duurt vijf seconden en gaat dan vanzelf uit', () => {
  const beelden = speel(true);
  expect(beelden.filter(Boolean).length / HZ).toBeCloseTo(ALARM_S, 1);
  expect(beelden.at(-1)).toBeNull();
});

test('knippert nooit vaker dan twee keer per seconde', () => {
  const beelden = speel(true);
  const aan = beelden.flatMap((beeld, i) => (beeld === 'alarmlicht' && beelden[i - 1] !== 'alarmlicht' ? [i / HZ] : []));
  expect(aan.length).toBeGreaterThan(3);
  for (const moment of aan) expect(aan.filter((ander) => ander >= moment && ander < moment + 1).length).toBeLessThanOrEqual(2);
});

test('bij minder beweging blijft het rustig rood', () => {
  expect(new Set(speel(false))).toEqual(new Set(['alarmlicht', null]));
});
