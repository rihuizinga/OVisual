import { expect, it } from 'vitest';
import { beginRoute, type Loper } from '../../navigatie';
import { wachtNaPoort, wegDoorPoort } from './poortjes';

/** Een poortje op hoogte 0 waar je naar het oosten doorheen gaat. */
const maat = { x: 0, z: 0, rx: 1, rz: 0, diep: 0.8, breed: 0.4 };
const loper = (x: number, y: number): Loper => beginRoute({ x, y, z: 0 }, [{ x, y, z: 0 }, { x: 9, y: 0, z: 0 }]);
const inPoortje = (): Loper =>
  ({ ...loper(0, 0), poort: { poort: { maat }, beurt: { kant: 1 }, fase: 'door' } as unknown as Loper['poort'] });

it('gaat achter de eerste aan door een poortje', () => {
  expect(wegDoorPoort(loper(-4, 0), inPoortje())!.at(-1)).toEqual({ x: 9, y: 0, z: 0 });
  expect(wegDoorPoort(loper(4, 0), inPoortje())).toBeNull();
  expect(wachtNaPoort(loper(4, 0), inPoortje())).toBe(true);
});

it('loopt op het perron niet naar een poortje in de hal erboven', () => {
  expect(wegDoorPoort(loper(-4, -9), inPoortje())).toBeNull();
  expect(wachtNaPoort(loper(4, -9), inPoortje())).toBe(false);
});
