import { expect, test } from 'vitest';
import type { Terugplek } from '@/lib/3d/wereld/bouw/herstel';
import { laaddoel } from './laaddoel';

const plek = {
  gegevens: { plattegrond: { station: { lat: 52, lng: 4 } } }, stand: { x: 0, y: 0, z: -1113.2, hoek: 0 },
} as unknown as Terugplek;

test('laat je de weg wijzen, dan staat je doel op het laadscherm en niet het station', () => {
  const doel = { id: 'gamma', naam: 'de brievenbus', plek: { lat: 52.01, lng: 4.37 } };
  expect(laaddoel({ plek, wegdoel: doel })).toEqual({ kop: 'De weg naar', naam: 'De brievenbus', opKaart: doel.plek });
});

test('kom je terug van de kaart, dan zie je de plek waar je was', () => {
  const terug = laaddoel({ plek })!;
  expect(terug.naam).toBe('Waar je was');
  expect(terug.opKaart.lat).toBeCloseTo(52.01, 5);
  expect(terug.opKaart.lng).toBeCloseTo(4, 5);
});

test('begin je ergens, dan telt de plek die je koos', () => expect(laaddoel({ plek: null })).toBeNull());
