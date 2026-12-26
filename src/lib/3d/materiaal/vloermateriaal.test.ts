import { expect, test } from 'vitest';
import type { Weer } from '@/services/ov/types';
import { NAT, natVan, VLOER, vloermateriaal, type Vloersteen } from '.';
import { VLOERFUNCTIES } from './glsl/kies';

const SOORTEN = Object.keys(VLOER) as Vloersteen[];

test('elke vloer heeft een eigen nummer', () => {
  expect(new Set(Object.values(VLOER)).size).toBe(SOORTEN.length);
});

test('dezelfde vraag geeft hetzelfde materiaal, een andere wens niet', () => {
  expect(vloermateriaal('stoeptegel')).toBe(vloermateriaal('stoeptegel'));
  expect(vloermateriaal('stoeptegel')).not.toBe(vloermateriaal('stoeptegel', { buiten: true }));
  expect(vloermateriaal('stoeptegel', { hoek: 0.3 })).not.toBe(vloermateriaal('stoeptegel'));
});

test('soorten met een eigen programma delen dat niet per ongeluk', () => {
  const sleutels = SOORTEN.map((soort) => vloermateriaal(soort).customProgramCacheKey());
  expect(new Set(sleutels).size).toBe(SOORTEN.length);
});

test('de grafische kaart kent elk nummer', () => {
  // De laatste soort is de rest en heeft geen eigen regel.
  for (const nummer of Object.values(VLOER).slice(0, -1)) expect(VLOERFUNCTIES).toMatch(new RegExp(`soort == ${nummer}\\b`));
});

test('alleen regen maakt de straat nat, en motregen al flink', () => {
  const weer: Weer = { omschrijving: '', neerslag: 'geen', sterkte: 0.8, temperatuur: 5, bewolking: 1, mist: false, wind: 3 };
  expect(NAT.value).toBe(0);
  expect(natVan(null)).toBe(0);
  expect(natVan(weer)).toBe(0);
  expect(natVan({ ...weer, neerslag: 'sneeuw' })).toBe(0);
  expect(natVan({ ...weer, neerslag: 'regen', sterkte: 0.1 })).toBeGreaterThan(0.4);
  expect(natVan({ ...weer, neerslag: 'regen', sterkte: 1 })).toBe(1);
});
