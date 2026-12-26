import { expect, test } from 'vitest';
import type { Plaats, Vloer } from '../typen';
import { opPerron } from './uitstap';

/** Een trein langs de x-as; het perron ligt aan de kant van `z` groter dan nul. */
const trein = {
  naarWereld: ({ langs, opzij, hoogte }: { langs: number; opzij: number; hoogte: number }) => ({ x: langs, y: hoogte, z: opzij }),
  naarTrein: ({ x, y, z }: Plaats) => ({ langs: x, opzij: z, hoogte: y }),
};
const buiten = { x: 0, y: 1, z: 2.4, hoek: Math.PI };
const kaart = (vrij: (plek: Plaats) => boolean) => ({
  vloerBij: (plek: Plaats) => (vrij(plek) ? { soort: 'perron' } as Vloer : null),
  route: (van: Plaats, naar: Plaats) => [van, naar],
});
const trap = (x: number, y = 1) => ({ x, y, z: 3 });

test('na het uitstappen loop je een paar stappen langs het perron, richting de trap', () => {
  const rechts = opPerron(trein, buiten, kaart(() => true), [trap(40)]);
  expect(rechts.x).toBe(3.5);
  expect(rechts.z).toBeGreaterThan(buiten.z);
  // Je kijkt langs de trein, dus de camera staat niet in de trein.
  expect(Math.sin(rechts.hoek)).toBeGreaterThan(0.95);
  const links = opPerron(trein, buiten, kaart(() => true), [trap(-40), trap(5, 9)]);
  expect(links.x).toBe(-3.5);
  expect(Math.sin(links.hoek)).toBeLessThan(-0.95);
});

test('aan de andere kant van de trein loop je ook van de rand af', () => {
  expect(opPerron(trein, { ...buiten, z: -2.4 }, kaart(() => true), []).z).toBeLessThan(-2.4);
});

test('is er aan een kant geen perron, dan ga je de andere kant op, en zonder plek blijf je bij de deur', () => {
  expect(opPerron(trein, buiten, kaart(({ x }) => x < 1), [trap(40)]).x).toBe(-3.5);
  expect(opPerron(trein, buiten, kaart(({ x }) => Math.abs(x) < 3), []).x).toBe(2.5);
  const bijDeur = opPerron(trein, buiten, kaart(() => false), []);
  expect(bijDeur).toMatchObject({ x: buiten.x, z: buiten.z });
  // Ook dan kijk je langs de trein, en er niet tegenaan.
  expect(Math.abs(Math.sin(bijDeur.hoek))).toBeCloseTo(1);
});
