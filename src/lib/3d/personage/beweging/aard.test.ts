import { describe, expect, it } from 'vitest';
import { STANDAARD, type Uiterlijk } from '../uiterlijk';
import { GEWOON, looptempo, maakAard, matig } from './aard';

const iemand = (lijf: Partial<Uiterlijk['lijf']>, accessoires: Partial<Uiterlijk['accessoires']> = {}): Uiterlijk => ({
  ...STANDAARD,
  lijf: { ...STANDAARD.lijf, ...lijf },
  accessoires: { ...STANDAARD.accessoires, koffer: null, stok: false, ...accessoires },
});

describe('aard', () => {
  it('hoort vast bij iemand, en verschilt van mens tot mens', () => {
    expect(maakAard(0.4)).toEqual(maakAard(0.4));
    const passen = Array.from({ length: 40 }, (_, i) => maakAard((i * 0.618) % 1).pas);
    expect(Math.max(...passen) - Math.min(...passen)).toBeGreaterThan(0.12);
    expect(Math.min(...passen)).toBeGreaterThanOrEqual(0.9);
    expect(Math.max(...passen)).toBeLessThanOrEqual(1.1);
  });

  it('zet op een trap ieders voeten gewoon neer', () => {
    const { pas, veer, wieg, tenen, spoor } = matig(maakAard(0.7), 0);
    expect({ pas, veer, wieg, tenen, spoor }).toEqual({ pas: 1, veer: 1, wieg: 1, tenen: 0, spoor: 0 });
    expect(GEWOON.pas).toBe(1);
  });
});

describe('looptempo', () => {
  it('past bij leeftijd, lengte en wat iemand meedraagt', () => {
    const gewoon = looptempo(iemand({ leeftijd: 'volwassen', lengte: 1.75, bouw: 0.4 }));
    expect(gewoon).toBeCloseTo(1.38, 2);
    expect(looptempo(iemand({ leeftijd: 'volwassen', lengte: 1.92, bouw: 0.4 }))).toBeGreaterThan(gewoon);
    expect(looptempo(iemand({ leeftijd: 'oud', lengte: 1.75, bouw: 0.4 }))).toBeLessThan(gewoon);
    expect(looptempo(iemand({ leeftijd: 'volwassen', lengte: 1.75, bouw: 0.4 }, { stok: true }))).toBeLessThan(gewoon);
  });

  it('slentert of stapt door', () => {
    expect(looptempo(STANDAARD, -1)).toBeLessThan(looptempo(STANDAARD));
    expect(looptempo(STANDAARD, 1)).toBeGreaterThan(looptempo(STANDAARD));
  });
});
