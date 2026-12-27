import { expect, test } from 'vitest';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { winkelUiterlijk } from '../../../personage/werkkleding';
import { schortkleur } from '../../vorm/stijl/stijl';
import { schortVan } from '../mensenbeeld';

test('alleen het personeel draagt een schort, zonder jas of tas van thuis', () => {
  expect([schortVan({ soort: 'personeel' }, '#123456'), schortVan({ soort: 'klant' }, '#123456'), schortVan(undefined, '#123456')])
    .toEqual(['#123456', null, null]);
  const { kleding, accessoires } = winkelUiterlijk(vastToeval(), '#123456');
  expect(kleding.jas).toEqual({ soort: 'schort', kleur: '#123456' });
  expect(accessoires.tas.soort).toBe('geen');
});

test('het schort past bij de zaak: een eigen kleur, of anders de huiskleur', () => {
  expect(schortkleur('warenhuis', '#e4001b')).toBe('#e4001b');
  const eigen = (['burger', 'sushi', 'pasta'] as const).map((soort) => schortkleur(soort, '#123456'));
  expect(new Set([...eigen, '#123456']).size).toBe(4);
});
