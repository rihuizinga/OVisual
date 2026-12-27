import { expect, test } from 'vitest';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { winkelUiterlijk } from '../../../personage/werkkleding';
import { schortVan } from '../mensenbeeld';

test('alleen het personeel draagt een schort, zonder jas of tas van thuis', () => {
  expect([schortVan({ soort: 'personeel' }, '#123456'), schortVan({ soort: 'klant' }, '#123456'), schortVan(undefined, '#123456')])
    .toEqual(['#123456', null, null]);
  const { kleding, accessoires } = winkelUiterlijk(vastToeval(), '#123456');
  expect(kleding.jas).toEqual({ soort: 'schort', kleur: '#123456' });
  expect(accessoires.tas.soort).toBe('geen');
});
