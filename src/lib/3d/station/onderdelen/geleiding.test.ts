import { expect, test } from 'vitest';
import type { Bouwplaats } from '../basis/bouwplaats';
import { Oppervlak } from '../basis/oppervlak';
import { legGeleidelijn } from './geleiding';

const LIJN = [
  [0, 0],
  [0, 5],
  [4, 5],
] as const;

function leg() {
  const vlakken: Record<string, Oppervlak> = { geleide: new Oppervlak(), noppen: new Oppervlak() };
  legGeleidelijn({ vlak: (soort: string) => vlakken[soort] } as unknown as Bouwplaats, 1, LIJN.map(([v, u]) => [v, u]));
  return { geleide: vlakken.geleide!.bouw(), noppen: vlakken.noppen!.bouw() };
}

test('de ribbels lopen in de looprichting en de tegels zijn op ware grootte', () => {
  const { geleide } = leg();
  const [plek, uv] = [geleide.getAttribute('position'), geleide.getAttribute('uv')];
  for (let i = 0; i < plek.count; i += 4) {
    const zijde = (a: number, b: number) => Math.hypot(plek.getX(a) - plek.getX(b), plek.getZ(a) - plek.getZ(b));
    // Dwars op de lijn verandert alleen de eerste uv, langs de lijn alleen de tweede.
    expect(Math.abs(uv.getX(i + 1) - uv.getX(i))).toBeCloseTo(zijde(i, i + 1));
    expect(uv.getY(i + 1)).toBeCloseTo(uv.getY(i));
    expect(Math.abs(uv.getY(i + 2) - uv.getY(i + 1))).toBeCloseTo(zijde(i + 1, i + 2));
  }
});

test('elk punt van de lijn krijgt een vak noppen dat naar boven ligt', () => {
  const { noppen, geleide } = leg();
  expect(noppen.getAttribute('position').count / 4).toBe(LIJN.length);
  for (const vorm of [noppen, geleide]) {
    const normaal = vorm.getAttribute('normal');
    for (let i = 0; i < normaal.count; i++) expect(Math.abs(normaal.getY(i))).toBeCloseTo(1);
  }
});
