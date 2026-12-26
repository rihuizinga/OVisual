import { expect, test } from 'vitest';
import { filmischeSfeer, bepaalSfeer, zonrichting } from './sfeer';

const weer = { omschrijving: 'bewolkt', neerslag: 'geen', sterkte: 0, temperatuur: 5, bewolking: 1, mist: false, wind: 3 } as const;

test('zet de zon in de juiste windrichting', () => {
  const oost = zonrichting({ hoogte: 0, azimut: 90 });
  expect(oost.x).toBeCloseTo(1);
  expect(zonrichting({ hoogte: 0, azimut: 180 }).z).toBeCloseTo(1);
});

test("heeft 's nachts lampen aan en overdag uit", () => {
  expect(bepaalSfeer({ hoogte: -50, azimut: 0 }, null).lampen).toBe(1);
  expect(bepaalSfeer({ hoogte: 60, azimut: 180 }, null).lampen).toBeLessThan(0.05);
});

test('geeft bij bewolking minder zonlicht en geen sterren', () => {
  const dag = { hoogte: 40, azimut: 180 };
  expect(bepaalSfeer(dag, weer).lichtsterkte).toBeLessThan(bepaalSfeer(dag, null).lichtsterkte / 2);
  expect(bepaalSfeer({ hoogte: -50, azimut: 0 }, weer).sterren).toBe(0);
});

test('kiest zonder weerbericht een neutrale bewolkte lucht, zonder te doen alsof die gemeten is', () => {
  const sfeer = bepaalSfeer({ hoogte: 40, azimut: 180 }, null);
  expect(sfeer.bewolking).toBeCloseTo(0.5);
  expect(sfeer.weer).toBeNull();
});

test('houdt het overzicht ook midden in de nacht licht', () => {
  const nacht = filmischeSfeer({ hoogte: -40, azimut: 10 }, null);
  expect(nacht.lampen).toBeLessThan(0.3);
  expect(nacht.lichtsterkte).toBeGreaterThan(2);
});
