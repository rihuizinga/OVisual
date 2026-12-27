import { expect, test } from 'vitest';
import { ZAKEN } from '@/lib/3d/winkel/indeling/zaken';
import { PRODUCTEN, uitSchap } from '../producten';

test('elk product heeft een eigen id, een prijs en een maat die op een plank past', () => {
  expect(new Set(PRODUCTEN.map(({ id }) => id)).size).toBe(PRODUCTEN.length);
  for (const { prijs, maat, happen } of PRODUCTEN) {
    expect(prijs).toBeGreaterThan(50);
    expect(happen).toBeGreaterThan(0);
    maat.forEach((m) => expect(m).toBeLessThan(0.45));
  }
});

test('elke zaak met eigen schappen heeft waren om ze mee te vullen', () => {
  for (const { waren } of Object.values(ZAKEN)) {
    if (!waren) continue;
    const { wand, rug, midden, balie } = waren;
    for (const schap of [...wand, ...rug.flat(), ...midden.flat(), ...balie]) expect(uitSchap(schap).length).toBeGreaterThan(0);
  }
});

test('een drogist verkoopt niets om op te eten', () => {
  expect(uitSchap('verzorging', 'gezond').every(({ manier }) => manier === 'bewaren')).toBe(true);
});

test('alle etiketten passen op het gedeelde vel', () => {
  // Twaalf bij twaalf vakjes; komt er meer bij, maak dan een tweede vel in `productvel.ts`.
  expect(PRODUCTEN.length).toBeLessThanOrEqual(144);
});
