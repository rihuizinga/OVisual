import { expect, test } from 'vitest';
import { bepaalAanwijzing, inWoorden, koersNaar } from './wijzerLogica';

const plek = { lat: 52, lng: 5, nauwkeurigheid: 8 };
const noord = { lat: 52.002, lng: 5 };
const oost = { lat: 52, lng: 5.003 };

test('kent de windrichtingen', () => {
  expect(koersNaar(plek, noord)).toBeCloseTo(0);
  expect(koersNaar(plek, oost)).toBeCloseTo(90);
  expect(koersNaar(noord, plek)).toBeCloseTo(180);
});

test('de pijl draait mee met waar je heen kijkt', () => {
  const wijs = (koers: number, doel = noord) => bepaalAanwijzing({ plek, koers, doel });
  expect(wijs(0)).toEqual({ soort: 'pijl', hoek: 0, meters: 220 });
  expect(wijs(90)).toMatchObject({ hoek: -90 });
  expect(wijs(350, oost)).toMatchObject({ hoek: 100 });
  expect(inWoorden(wijs(0), '5').kop).toBe('Rechtdoor');
  expect(inWoorden(wijs(90), '5').kop).toBe('Naar links');
  expect(inWoorden(wijs(310), '5').kop).toBe('Schuin naar rechts');
  expect(inWoorden(wijs(180), '5').kop).toBe('Draai je om');
});

test('wijst niet als de plek te onzeker is, je er bijna bent of nog ver weg', () => {
  const soort = (extra: object, doel = noord) => bepaalAanwijzing({ plek: { ...plek, ...extra }, koers: 0, doel }).soort;
  expect(soort({ nauwkeurigheid: 90 })).toBe('onzeker');
  expect(soort({}, { lat: 52.0001, lng: 5 })).toBe('bijna');
  expect(soort({ lat: 51 })).toBe('ver');
  expect(bepaalAanwijzing({ plek: null, koers: 0, doel: noord }).soort).toBe('zoeken');
  expect(bepaalAanwijzing({ plek, koers: null, doel: noord }).soort).toBe('zoeken');
});
