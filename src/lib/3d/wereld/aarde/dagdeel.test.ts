import { expect, test } from 'vitest';
import { LICHTSTAPPEN, lichtstap, sfeerOp } from './dagdeel';

const DELFT = { lat: 52.007, lng: 4.356 };
const NACHT = Date.UTC(2026, 11, 26, 1);

test('op straat is het echt nacht, hoog in de lucht zie je genoeg', () => {
  expect(lichtstap(0)).toBe(0);
  expect(lichtstap(900)).toBe(LICHTSTAPPEN);
  const [straat, lucht] = [sfeerOp(NACHT, DELFT, null, 0), sfeerOp(NACHT, DELFT, null, LICHTSTAPPEN)];
  expect(straat.lampen).toBe(1);
  expect(lucht.lichtsterkte).toBeGreaterThan(straat.lichtsterkte * 2);
  expect(lucht.nevel[1]).toBeGreaterThan(straat.nevel[1]);
});
