import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../../wereld/typen';
import { schuifOpzij } from './schatTrap';

/** Een perron langs z, zo breed als gevraagd, met een trap van 1,4 meter breed in het midden. */
const perron = (breed: number) =>
  ({ id: 'perron', vlak: [[-breed / 2, -20], [breed / 2, -20], [breed / 2, 20], [-breed / 2, 20]] }) as unknown as Vloer;
const trap = [[0, 0], [0, 12]] as const satisfies readonly Punt[];
const spoorOp = (spoor: number) => ([x]: Punt) => Math.abs(x - spoor);

test('op een smal perron schuift de trap weg van het spoor, zodat een rolstoel erlangs kan', () => {
  for (const kant of [-1, 1]) {
    const [begin, eind] = schuifOpzij(trap, 1.4, perron(2.9), spoorOp(kant * 3));
    expect(begin[0]).toBeCloseTo(-kant * 0.7, 0);
    expect(eind[0]).toBeCloseTo(begin[0]);
    expect(1.45 + Math.abs(begin[0]) - 0.7).toBeGreaterThanOrEqual(1.2);
  }
});

test('is er al ruimte genoeg, of kan het toch niet, dan blijft de trap in het midden', () => {
  expect(schuifOpzij(trap, 1.4, perron(6), spoorOp(4))).toEqual(trap);
  expect(schuifOpzij(trap, 1.4, perron(2.2), spoorOp(3))).toEqual(trap);
});
