import { expect, test } from 'vitest';
import { kijkhelling, kijkNaarRaam, leunOver, plekOmOpTeStaan } from './raamblik';

// Het gangpad loopt van zuid naar noord; oost is x groter.
const GANG = { x: 0, y: 0, z: 0 };

test('je kijkt schuin naar het raam, aan welke kant je ook zit en welke kant je stoel ook op staat', () => {
  const blik = (x: number, hoek: number) => kijkNaarRaam({ x, y: 0, z: 0, hoek }, GANG);
  for (const x of [-0.8, 0.8]) {
    for (const hoek of [0, Math.PI]) {
      const kijk = blik(x, hoek);
      // Naar buiten, met de stoel voor je nog in beeld.
      expect(Math.sign(Math.sin(kijk))).toBe(Math.sign(x));
      expect(Math.cos(kijk - hoek)).toBeGreaterThan(0.8);
      // Je hoofd leunt naar achteren en naar het gangpad.
      const { x: opzij, z: langs } = leunOver({ x, y: 0, z: 0, hoek }, GANG);
      expect(Math.sign(opzij)).toBe(-Math.sign(x));
      expect(Math.sign(langs)).toBe(Math.sign(Math.cos(hoek)));
    }
  }
});

test('opstaan kan altijd, waar je ook heen kijkt, en de knop hangt aan de kant van het gangpad', () => {
  const zonder = { x: 0.8, y: 0, z: 0, hoek: 0 };
  const stoelen = [zonder, { ...zonder, raam: { x: 1.4, y: 1.2, z: -0.3 } }];
  for (const [stoel, kijkhoek] of stoelen.flatMap((een) => [0, 1, 2.5, -2].map((hoek) => [een, hoek] as const))) {
    const plek = plekOmOpTeStaan(stoel, GANG, kijkhoek);
    const oog = leunOver(stoel, GANG, 'raam' in stoel ? stoel.raam : undefined);
    const opzij = Math.atan2(plek.x - stoel.x - oog.x, stoel.z + oog.z - plek.z) - kijkhoek;
    // Een telefoon rechtop toont ongeveer vijftien graden naar elke kant.
    expect(Math.abs(Math.sin(opzij))).toBeLessThan(Math.sin(0.25));
    expect(Math.cos(opzij)).toBeGreaterThan(0.9);
    // Rechts van het gangpad zit het raam rechts, dus de knop hangt links.
    expect(Math.sin(opzij)).toBeLessThan(0);
  }
});

test('weet de stoel zijn raam, dan kijk je vanaf je ogen precies naar die plek', () => {
  for (const [x, hoek] of [[0.8, 0], [-0.8, Math.PI], [0.8, Math.PI]] as const) {
    const stoel = { x, y: 0, z: 0, hoek };
    for (const z of [-1, -0.2, 0.3]) {
      const raam = { x: Math.sign(x) * 1.4, y: 1.2, z };
      const [oog, kijk] = [leunOver(stoel, GANG, raam), kijkNaarRaam(stoel, GANG, raam)];
      const [dx, dz] = [raam.x - x - oog.x, raam.z - oog.z];
      expect(Math.sin(kijk)).toBeCloseTo(dx / Math.hypot(dx, dz));
      expect(-Math.cos(kijk)).toBeCloseTo(dz / Math.hypot(dx, dz));
    }
  }
});

test('kijk je naar je raam, dan zit de leuning van de stoel naast je er niet voor', () => {
  // Op de stoel aan het gangpad. De leuning naast je loopt van je rug tot net achter het midden van de zitting.
  const stoel = { x: 0.55, y: 0, z: 0, hoek: 0 };
  const raam = { x: 1.4, y: 1.2, z: -0.3 };
  const oog = leunOver(stoel, GANG, raam);
  const kijk = kijkNaarRaam(stoel, GANG, raam);
  // Ook aan de rand van het beeld kijk je er nog langs.
  const rand = kijk + 0.25;
  const bijBuur = oog.z - Math.cos(rand) * ((0.5 - oog.x) / Math.sin(rand));
  expect(bijBuur).toBeLessThan(0);
  // En wie tegenover je zit, met de borst nog geen meter verder, vult het beeld niet.
  expect(Math.atan2(0.9 - oog.x, oog.z + 0.85)).toBeLessThan(kijk - 0.25);
});

test('op een klapstoel dwars in de wagon kijk je recht vooruit', () => {
  const stoel = { x: 1.1, y: 0, z: 0, hoek: -Math.PI / 2 };
  expect(kijkNaarRaam(stoel, GANG)).toBe(stoel.hoek);
  expect(leunOver(stoel, GANG)).toEqual({ x: 0, z: 0 });
});

test('de rand van het raam ligt op twee derde van het beeld of lager, ook bij een hoog raam', () => {
  const HALF = Math.tan((29 * Math.PI) / 180);
  // Borsthoogte boven de vloer, zoals in de VIRM, SLT, ICM en SNG; aan het gangpad en aan het raam.
  for (const borst of [0.83, 0.91, 1.05, 1.12]) for (const x of [0.7, 1.1]) for (const hoek of [0, Math.PI]) {
    const stoel = { x, y: 2, z: 0, hoek };
    const raam = { x: 1.3, y: 3.18, z: -Math.cos(hoek) * 0.7, diep: 1.18 - borst };
    const oog = leunOver(stoel, GANG, raam);
    const ver = (1.3 - x - oog.x) / Math.abs(Math.sin(kijkNaarRaam(stoel, GANG, raam) - hoek));
    const onder = Math.atan2(1.18 - borst, ver) - kijkhelling(stoel, GANG, raam);
    const plek = 0.5 + Math.tan(onder) / HALF / 2;
    expect(plek).toBeGreaterThan(0.66);
    expect(plek).toBeLessThan(1.1);
  }
  // Zonder raam kijk je de wagon in, een tikje omlaag.
  expect(kijkhelling({ x: 1.1, y: 0, z: 0, hoek: 0 }, GANG)).toBeCloseTo(0.08);
});
