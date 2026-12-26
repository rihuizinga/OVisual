import { expect, test } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { kaarttitel, padVan, standTekst, stopsVan } from './reisOpKaart';

test('neemt alleen stops met een plek mee en markeert in- en uitstappen', () => {
  const plek = { lat: 52, lng: 5 };
  const etappe = {
    ...maakEtappe({ ...maakStop('A', '10:00'), plek }, { ...maakStop('C', '11:00'), plek }),
    tussenstops: [{ ...maakStop('B', '10:30'), plek }, { ...maakStop('X', '10:40'), plek: null }],
  };
  expect(stopsVan(etappe).map(({ halte, eindpunt }) => [halte, eindpunt])).toEqual([['A', true], ['B', false], ['C', true]]);
});

test('is eerlijk als de trein geen positie meldt', () => {
  expect(standTekst('123', undefined, String)).toBe('Trein 123 meldt nu geen positie');
  const trein = { ritnummer: '123', lat: 0, lng: 0, snelheid: 99.6, bijgewerkt: '10:00' };
  expect(standTekst('123', trein, String)).toBe('100 km/u, bijgewerkt 10:00');
});

test('volgt de echte weg, of anders de haltes', () => {
  const plek = { lat: 52, lng: 5 };
  const rit = maakEtappe(maakStop('A', '10:00', { plek }), maakStop('B', '10:10', { plek }));
  const pad = [plek, { lat: 52.1, lng: 5 }, { lat: 52.2, lng: 5 }];
  expect(padVan(rit)).toHaveLength(2);
  expect(padVan({ ...rit, pad })).toBe(pad);
});

test('noemt de lijn, de trein of het lopen', () => {
  const rit = maakEtappe(maakStop('A', '10:00'), maakStop('B', '10:10'));
  expect(kaarttitel(rit)).toBe('Intercity 1234 volgen');
  const tram = { ...rit, soort: 'tram' as const, naam: 'Tram', ritnummer: null, lijn: { nummer: '4', kleur: null } };
  expect(kaarttitel(tram)).toBe('Tram 4 op de kaart');
  expect(kaarttitel({ ...rit, soort: 'lopen' })).toBe('Lopen naar B');
});
