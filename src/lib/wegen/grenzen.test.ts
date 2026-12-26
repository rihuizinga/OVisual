import { describe, expect, test } from 'vitest';
/** Meters rond het midden: x naar oost, z naar zuid. */
type Punt = readonly [x: number, z: number];
import { dunUit, oppervlak, vereenvoudig, zijde } from './grenzen';

/** Grens van z=0 naar z=10 die een centimeter heen en weer wiebelt. */
const GRENS: Punt[] = Array.from({ length: 11 }, (_, i) => [i % 2 ? 5.01 : 5, i]);
const links: Punt[] = [[0, 0], ...GRENS, [0, 10]];
const rechts: Punt[] = [[10, 10], ...[...GRENS].reverse(), [10, 0]];

const zijdenVan = (ring: Punt[]) => ring.map((punt, i) => zijde(punt, ring[(i + 1) % ring.length]!));

describe('grenzen vereenvoudigen', () => {
  test('kleine wiebels verdwijnen, een echte hoek blijft', () => {
    expect(dunUit(GRENS, 0.03)).toEqual([[5, 0], [5, 10]]);
    expect(dunUit([[0, 0], [5, 0], [5, 5]], 0.03)).toHaveLength(3);
  });

  test('buren houden precies dezelfde grens, ook als ze andersom lopen', () => {
    const [[a], [b]] = vereenvoudig([[links], [rechts]], 0.03) as [[Punt[]], [Punt[]]];
    expect(a.length).toBeLessThan(links.length);
    expect(zijdenVan(a).filter((naam) => zijdenVan(b).includes(naam))).toHaveLength(1);
    expect(Math.abs(oppervlak(a)) + Math.abs(oppervlak(b))).toBeCloseTo(100, 6);
  });

  test('waar drie stukken elkaar raken, blijft het punt staan', () => {
    const [onder, boven]: Punt[][] = [[[5, 0], [10, 0], [10, 4], [5.01, 4]], [[5.01, 4], [10, 4], [10, 10], [5, 10]]];
    const uit = vereenvoudig([[[[0, 0], [5, 0], [5.01, 4], [5, 10], [0, 10]]], [onder!], [boven!]], 0.03);
    expect(uit.every(([ring]) => ring!.some(([x, z]) => x === 5.01 && z === 4))).toBe(true);
  });

  test('een ring zonder oppervlak valt weg', () => {
    expect(vereenvoudig([[[[0, 0], [0, 0], [1, 1]]]], 0.03)).toEqual([[]]);
  });
});
