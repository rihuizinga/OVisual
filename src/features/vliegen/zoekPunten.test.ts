import { expect, test } from 'vitest';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { bijStadsrand } from '@/services/omgeving/stadsdelen';
import kaart from '@/services/omgeving/zoekkaart/DT-plekken.json';
import type { Pleksoort } from '@/services/omgeving/zoekkaart';
import { inDeStad, STAD, STARTPUNTEN, zoekpunt } from './kaart/punten';
import { zoekPunten } from './zoekPunten';

const PUNTEN = [
  ...STARTPUNTEN,
  ...kaart.plekken.map(([soort, naam, adres, lat, lng]) => zoekpunt({
    soort: soort as Pleksoort, naam: naam as string, adres: adres as string, plek: { lat: lat as number, lng: lng as number },
  })),
];
const zoek = (tekst: string, vanaf: { lat: number; lng: number } = STAD.midden) => zoekPunten(PUNTEN, tekst, vanaf);

test('elk punt ligt in Delft en heeft een eigen nummer', () => {
  expect(PUNTEN.filter(({ plek }) => !inDeStad(plek)).map(({ naam }) => naam)).toEqual([]);
  expect(new Set(PUNTEN.map(({ id }) => id)).size).toBe(PUNTEN.length);
});

test('naar elk pakketpunt kun je echt toe lopen: het ligt niet voorbij de rand van de stad', () => {
  const naar = maakProjectie(STAD.midden);
  const buiten = PUNTEN.filter(({ soort, plek }) => {
    const [x, z] = naar([plek.lat, plek.lng]);
    return soort === 'pakket' && bijStadsrand('DT', { x, z });
  });
  expect(buiten.map(({ naam, uitleg }) => `${naam}, ${uitleg}`)).toEqual([]);
});

test('zoek je Gamma, dan staat de bouwmarkt bovenaan', () => {
  expect(zoek('gamma')[0]!.punt).toMatchObject({ naam: 'Gamma', uitleg: 'Winkel, Leeuwenstein 35' });
});

test('bij een soort staat het dichtstbijzijnde bovenaan, en dat hangt af van waar je bent', () => {
  for (const wat of ['container', 'Brievenbus', 'pakketpunt', 'supermarkt']) {
    const [station, tanthof] = [zoek(wat), zoek(wat, { lat: 51.982, lng: 4.346 })];
    expect(station.length).toBeGreaterThan(8);
    expect(station.map(({ meters }) => meters)).toEqual(station.map(({ meters }) => meters).sort((a, b) => a - b));
    expect(station[0]!.punt.id).not.toBe(tanthof[0]!.punt.id);
    expect(station[0]!.meters).toBeLessThan(600);
  }
});

test('je vindt pakketpunten ook op merk, en plekken op straatnaam', () => {
  expect(zoek('postnl').every(({ punt }) => punt.soort === 'pakket')).toBe(true);
  expect(zoek('dhl').length).toBeGreaterThan(8);
  for (const merk of ['DHL', 'UPS', 'Vinted Go', 'Budbee']) expect(zoek(merk)[0]!.punt).toMatchObject({ soort: 'pakket', kort: merk });
  expect(zoek('hema')[0]!.punt.soort).not.toBe('pakket');
  expect(zoek('leeuwenstein').every(({ punt }) => punt.uitleg.includes('Leeuwenstein'))).toBe(true);
  expect(zoek('leeuwenstein 35').map(({ punt }) => punt.naam)).toContain('Gamma');
});

test('met en zonder accenten, en niets bij een leeg vak of onzin', () => {
  expect(zoek('  oude ke')[0]!.punt.naam).toBe('Oude Kerk');
  expect(zoek('sniezka')[0]!.punt.naam).toMatch(/nieżka/);
  expect([zoek(''), zoek('xqzzt')]).toEqual([[], []]);
});
