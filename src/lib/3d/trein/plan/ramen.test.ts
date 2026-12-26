import { describe, expect, test } from 'vitest';
import { hoekstraal, randafstand, randpunten } from './ramen';

const raam = { van: 2, tot: 4, onder: 1, boven: 2 };

describe('ronde ramen', () => {
  test('de hoek zelf valt buiten het raam, de rand ligt op nul', () => {
    const straal = hoekstraal(raam);
    expect(randafstand(raam, straal, 3, 1.5)).toBeCloseTo(-0.5);
    expect(randafstand(raam, straal, 4, 1.5)).toBeCloseTo(0);
    expect(randafstand(raam, straal, 4, 2)).toBeGreaterThan(0.03);
    expect(randafstand(raam, straal, 4.1, 1.5)).toBeCloseTo(0.1);
  });

  test('de punten rondom liggen op de rand, of er even ver buiten', () => {
    for (const extra of [0, 0.05]) {
      for (const [langs, hoogte] of randpunten(raam, extra)) {
        expect(randafstand(raam, hoekstraal(raam), langs, hoogte)).toBeCloseTo(extra);
      }
    }
  });

  test('een smalle deurruit wordt bijna een ovaal', () => {
    expect(hoekstraal({ van: 0, tot: 0.35, onder: 0, boven: 1.2 })).toBeGreaterThan(0.14);
  });
});
