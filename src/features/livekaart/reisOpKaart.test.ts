import { expect, test } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import { standTekst, stopsVan } from './reisOpKaart';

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
