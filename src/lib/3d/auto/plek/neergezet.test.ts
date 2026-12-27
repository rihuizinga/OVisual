import { describe, expect, it } from 'vitest';
import type { Geparkeerd } from '../typen';
import { maakNeergezet } from './neergezet';

const VAK: Geparkeerd = { id: 'a', soort: 'hatchback', kleur: '#fff', kenteken: 1, x: 200, y: 0, z: 0, hoek: 0, helling: 0 };
const ROUTE = [[[0, -50], [0, 50]]] as const;
const bij = (x: number) => ({ x, y: 0, z: 0 });

describe('een auto die je ergens neerzet', () => {
  it('blijft staan waar hij niemand hindert', () => {
    const neergezet = maakNeergezet(ROUTE);
    neergezet.pak(VAK);
    neergezet.zet({ ...VAK, x: 6 });
    expect(neergezet.rondom()).toHaveLength(0);
    expect(neergezet.terug(bij(900), false).size).toBe(0);
    expect(neergezet.verwerk([VAK], null)).toEqual([{ ...VAK, x: 6 }]);
  });

  it('gaat van de busbaan terug naar zijn vak als jij het niet ziet, of zelf in de bus zit', () => {
    for (const [ik, inBus] of [[bij(500), false], [bij(10), true]] as const) {
      const neergezet = maakNeergezet(ROUTE);
      neergezet.pak(VAK);
      neergezet.zet({ ...VAK, x: 1 });
      expect(neergezet.rondom().length).toBeGreaterThan(4);
      expect(neergezet.terug(bij(30), false).size).toBe(0);
      expect(neergezet.terug(bij(230), false).size).toBe(0);
      expect(neergezet.terug(ik, inBus)).toEqual(new Map([['a', VAK]]));
      expect(neergezet.rondom()).toHaveLength(0);
      expect(neergezet.verwerk([VAK], null)).toEqual([VAK]);
    }
  });

  it('verdwijnt als er al een andere auto van jou in zijn vak staat', () => {
    const neergezet = maakNeergezet(ROUTE);
    neergezet.pak(VAK);
    neergezet.zet({ ...VAK, x: 1 });
    neergezet.zet({ ...VAK, id: 'b', z: 1 });
    expect(neergezet.terug(bij(500), false)).toEqual(new Map([['a', null]]));
  });

  it('laat het vak leeg van de auto waar je in rijdt', () => {
    const neergezet = maakNeergezet(ROUTE);
    neergezet.pak(VAK);
    expect(neergezet.verwerk([VAK], { ...VAK, x: 90 })).toEqual([]);
  });
});
