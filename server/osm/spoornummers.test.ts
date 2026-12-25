// @vitest-environment node
import { expect, test } from 'vitest';
import { nummersBij } from './spoornummers.ts';

test('kent de sporen van Utrecht Centraal', () => {
  const nummers = nummersBij({ lat: 52.0893, lng: 5.1101 }, { lat: 0.0032, lng: 0.005 });
  const treinen = nummers.filter(({ soort }) => soort === 'trein').map(({ nummer }) => nummer);
  expect(treinen).toEqual(expect.arrayContaining(['1', '8', '18', '21']));
  expect(nummers.some(({ soort, nummer }) => soort === 'tram' && nummer === 'B1')).toBe(true);
});
