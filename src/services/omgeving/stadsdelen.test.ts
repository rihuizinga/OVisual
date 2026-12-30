import { expect, test } from 'vitest';
import { bijStadsrand, inStadsdeel, stadsdelen } from './stadsdelen';

test('van het noorden tot het zuiden van Delft zit er nergens een gat tussen de stukken', () => {
  // Elke tien meter langs lijnen door de stad: van Ypenburgse Poort tot Abtswoude, en van Den Hoorn tot Delfgauw.
  const gaten: string[] = [];
  const kijk = (x: number, z: number) => void (bijStadsrand('DT', { x, z }) && gaten.push(`${x},${z}`));
  for (let z = -2600; z < 4400; z += 10) for (const x of [600, 1000, 1400]) kijk(x, z);
  for (let x = -1800; x < 1300; x += 10) for (const z of [-700, -200, 300, 900, 1500]) kijk(x, z);
  expect(gaten).toEqual([]);
});

test('buiten de gemeente houdt de stad op, en van andere stations weten we dat niet', () => {
  expect(bijStadsrand('DT', { x: -2479, z: 2000 })).toBe(true);
  expect(bijStadsrand('UT', { x: 0, z: 0 })).toBeNull();
  expect(inStadsdeel('DT', { x: 1000, z: 3000 })).toBe(true);
  expect(inStadsdeel('DT', { x: 9000, z: 3000 })).toBe(false);
});

test('de buitenwijken overlappen elkaar niet, want dan ligt er twee keer straat', () => {
  const vakken = stadsdelen('DT').filter(({ naam }) => naam.startsWith('wijk-'))
    .flatMap(({ naam, vakken: eigen }) => eigen.map((vak) => ({ naam, vak })));
  const dubbel = vakken.flatMap(({ naam, vak: a }, i) => vakken.slice(i + 1)
    .filter(({ vak: b }) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1)
    .map((ander) => `${naam} en ${ander.naam}`));
  expect(dubbel).toEqual([]);
});
