import { expect, test } from 'vitest';
import { hangplekken, maakKerstverlichting } from '.';
import { boomlampjes, kerstboomlampjes, maakBoomkeuze } from './boomlicht';
import { ORNAMENT_M, ornamentlampjes } from './ornament';

const DELFT = { lat: 52.0066680908203, lng: 4.35638904571533 };
const KERST = new Date('2026-12-20T18:00:00Z');

test('de verlichting hangt er alleen in de kersttijd, en alleen in Delft', () => {
  const stand = { lampen: { value: 1 } };
  const kerst = maakKerstverlichting(stand, KERST);
  expect(kerst.verplaats(DELFT)?.children).toHaveLength(2);
  expect(kerst.verplaats({ lat: 52.37, lng: 4.9 })).toBeNull();
  kerst.opruimen();
  expect(maakKerstverlichting(stand, new Date('2026-07-01T12:00:00Z')).verplaats(DELFT)).toBeNull();
});

test('elk ornament past tussen de gevels, en je loopt eronderdoor', () => {
  const laagst = Math.min(...ornamentlampjes().map(([, y]) => y));
  for (const { half, maat, y } of hangplekken()) {
    expect(maat * ORNAMENT_M).toBeLessThan(half * 2);
    expect(maat).toBeGreaterThan(0.3);
    expect(y + laagst * maat).toBeGreaterThan(5);
  }
});

test('links en rechts van de gouden bol hangt hetzelfde lint', () => {
  const wit = ornamentlampjes().filter(([, , , tint]) => tint < 2);
  const som = wit.reduce((alles, [x]) => alles + x, 0);
  expect(som).toBeCloseTo(0, 5);
  expect(Math.max(...wit.map(([x]) => x))).toBeCloseTo(ORNAMENT_M / 2, 0);
});

test('bomen aan de Brabantse Turfmarkt en het Bastiaansplein krijgen lichtjes, die bij het station niet', () => {
  const inStraat = maakBoomkeuze(DELFT);
  expect(inStraat({ x: 286, z: -409 })).toBe(true);
  expect(inStraat({ x: 530, z: -262 })).toBe(true);
  expect(inStraat({ x: 20, z: 10 })).toBe(false);
});

test('de lampjes blijven in de boom en van de grond', () => {
  for (const [x, y, z] of [...boomlampjes(3), ...kerstboomlampjes(11.5)]) {
    expect(Math.hypot(x, z)).toBeLessThan(5.5);
    expect(y).toBeGreaterThan(1);
    expect(y).toBeLessThan(11.6);
  }
});
