// @vitest-environment node
import { expect, test } from 'vitest';
import { leesVoorzieningen } from './voorzieningen.ts';

const uren = [{ dayOfWeek: 5, startTime: '11:00', endTime: '02:00', closesNextDay: true }];

test('leest naam, kleur, plek en tijden per vestiging', () => {
  const [eerste, tweede] = leesVoorzieningen([
    {
      type: 'station-retail',
      name: 'Smullers',
      categories: ['Eten & Drinken', 'station-foodAndDrink'],
      primaryColor: 'D98D1B',
      openingHours: uren,
      locations: [{ description: 'in het station', lat: 52, lng: 4 }, {}],
    },
  ]);
  expect(eerste).toMatchObject({
    naam: 'Smullers',
    soort: 'eten',
    kleur: '#d98d1b',
    plek: { lat: 52, lng: 4 },
    uren: [{ dag: 5, van: '11:00', tot: '02:00', volgendeDag: true }],
  });
  expect(tweede!.plek).toBeNull();
});

test('laat haltes en adressen weg en ziet zwart als onbekende kleur', () => {
  const lijst = leesVoorzieningen([
    { type: 'stop', name: 'Stops', locations: [{}] },
    { type: 'stationfacility', name: 'Toilet', primaryColor: '000000', locations: [{ lat: 52, lng: 4 }] },
  ]);
  expect(lijst).toHaveLength(1);
  expect(lijst[0]).toMatchObject({ naam: 'Toilet', soort: 'dienst', kleur: null, uren: [] });
});
