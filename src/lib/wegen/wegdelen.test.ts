import { expect, it } from 'vitest';
import { maakWegvlakken, type Wegobject } from './wegdelen';

const vlak = (functie: string, hoogte = 0, precies: string | null = 'asfalt'): Wegobject => ({
  geometry: { type: 'Polygon', coordinates: [[[4.35, 52], [4.3505, 52], [4.351, 52], [4.351, 52.001], [4.35, 52.001], [4.35, 52]]] },
  properties: { functie, relatieve_hoogteligging: hoogte, plus_fysiek_voorkomen: precies },
});

it('houdt alleen wegen over waar je mag komen en laat overbodige punten weg', () => {
  const uit = maakWegvlakken({ lat: 52, lng: 4.35 }, [
    vlak('fietspad'), vlak('spoorbaan'), vlak('rijbaan autosnelweg'), vlak('fietspad', -1), vlak('voetpad op trap'),
    vlak('voetpad', 0, null),
  ]);
  expect(uit.map(({ soort, verharding }) => [soort, verharding])).toEqual([['fietspad', 'asfalt'], ['voetgebied', null]]);
  expect(uit[0]!.randen[0]).toHaveLength(5);
  expect(uit[0]!.randen[0]![0]).toEqual([52, 4.35]);
});
