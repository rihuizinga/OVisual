import { afterEach, expect, test, vi } from 'vitest';
import { maakBeurt, maakVerdeler, verzamel, voltooi, werkDoor } from './werk';

let nu = 0;
const metKlok = () => {
  nu = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => nu);
};
afterEach(() => vi.restoreAllMocks());

test('alle wachtrijen samen blijven binnen de tijd van één beeld, en niemand blijft wachten', () => {
  metKlok();
  const [verdeel, gewerkt] = [maakVerdeler(), [0, 0, 0]];
  const taken = gewerkt.map((_, i) => (ms: number) => {
    gewerkt[i]! += ms;
    nu += ms;
  });
  for (let beeld = 0; beeld < 30; beeld++) {
    const begin = nu;
    verdeel(taken, 6);
    expect(nu - begin).toBe(6);
  }
  expect(gewerkt).toEqual([60, 60, 60]);
});

test('een traag beeld maakt het volgende beeld niet nog trager', () => {
  metKlok();
  const beurt = maakBeurt();
  for (let beeld = 0; beeld < 5; beeld++) {
    nu += 1000;
    expect(beurt(4)).toBeLessThanOrEqual(20);
  }
});

test('in hapjes verzamelen geeft hetzelfde als in één keer', () => {
  metKlok();
  const lijst = [1, 2, 3, 4, 5];
  const werk = verzamel(lijst, 2, (getal) => [getal, getal * 10]);
  expect(werkDoor(werk, 0)).toBeNull();
  expect(werkDoor(werk, 0)).toBeNull();
  expect(werkDoor(werk, 0)).toEqual([lijst.flatMap((getal) => [getal, getal * 10])]);
  expect(voltooi(verzamel([], 1, () => []))).toEqual([]);
});
