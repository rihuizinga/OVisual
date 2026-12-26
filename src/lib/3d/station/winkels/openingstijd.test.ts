import { expect, test } from 'vitest';
import { isOpen } from './openingstijd';

const dag = (d: number, van: string, tot: string, volgendeDag = false) => ({ dag: d, van, tot, volgendeDag });

test('rekent in Nederlandse tijd', () => {
  const uren = [dag(1, '07:00', '20:00')];
  expect(isOpen(uren, new Date('2026-12-28T06:30:00Z'))).toBe(true);
  expect(isOpen(uren, new Date('2026-12-28T05:30:00Z'))).toBe(false);
  expect(isOpen(uren, new Date('2026-12-28T19:00:00Z'))).toBe(false);
});

test('blijft open na middernacht van de vorige dag', () => {
  const uren = [dag(5, '11:00', '02:00', true)];
  expect(isOpen(uren, new Date('2026-12-26T00:30:00Z'))).toBe(true);
  expect(isOpen(uren, new Date('2026-12-26T01:30:00Z'))).toBe(false);
});

test('de hele dag open en onbekend', () => {
  expect(isOpen([dag(6, '00:00', '24:00', true)], new Date('2026-12-26T22:59:00Z'))).toBe(true);
  expect(isOpen([dag(6, '06:00', '24:00')], new Date('2026-12-26T22:30:00Z'))).toBe(true);
  expect(isOpen([], new Date())).toBeNull();
});
