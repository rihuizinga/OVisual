import { expect, test, vi } from 'vitest';
import type { Rijstand } from '@/lib/3d/bus/binnen/ligging';
import type { RijdendeBus } from '@/lib/3d/bus/vloot/bus';
import { inBocht, maakBusklank } from './bussen';

const bakken = (...hoeken: number[]): Rijstand =>
  ({ x: 0, y: 0, z: 0, hoek: 0, bakken: hoeken.map((hoek, i) => ({ van: i * 8, stand: { x: 0, y: 0, z: 0, hoek } })) }) as Rijstand;

test('de wielen van een tram zingen alleen als hij knikt, ook langs het zuiden', () => {
  expect(inBocht(bakken(1, 1, 1, 1))).toBe(false);
  expect(inBocht(bakken(1, 1, 1.2, 1.4))).toBe(true);
  expect(inBocht(bakken(Math.PI - 0.01, -Math.PI + 0.01))).toBe(false);
  expect(inBocht(bakken())).toBe(false);
});

test('een bus en een tram rijden elk met hun eigen geluid, en het piepje van je kaart klinkt waar je bent', () => {
  const link = { speel: vi.fn(), volgBus: vi.fn(() => () => {}), bus: vi.fn(), volgTram: vi.fn(() => () => {}), rails: vi.fn() };
  const klank = maakBusklank(link as unknown as Parameters<typeof maakBusklank>[0]);
  const rit = (naam: string) =>
    ({ soort: { naam }, vertrek: { rit: naam }, stand: () => bakken(), rit: { snel: 5 } }) as unknown as RijdendeBus;
  klank.volg(rit('bus'), () => true);
  klank.volg(rit('tram'), () => false);
  expect(link.volgBus).toHaveBeenCalledWith('bus', expect.any(Function));
  expect(link.volgTram).toHaveBeenCalledWith('tram', expect.any(Function));
  const plek = { x: 1, y: 1, z: 1 };
  klank.speel('kaartpiep', plek, 'bus', true);
  expect(link.speel).toHaveBeenCalledWith('kaartpiep', plek, 'trein');
  klank.speel('deur', plek, 'tram', true);
  expect(link.rails).toHaveBeenCalledWith('tramdeur', plek, true);
  klank.speel('deur', plek, 'bus', false);
  expect(link.bus).toHaveBeenCalledWith('deur', plek, false);
});
