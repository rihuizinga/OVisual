// @vitest-environment node
import { expect, it } from 'vitest';
import { maakTerreindelen, maakWegdelen } from './grond.ts';
import type { Wegobject } from '../../src/lib/wegen/wegdelen.ts';

const vierkant = (van: number, tot: number): [number, number][] => [[van, 52], [tot, 52], [tot, 52.001], [van, 52.001], [van, 52]];
const object = (properties: Partial<Wegobject['properties']>, ...gaten: [number, number][][]): Wegobject => ({
  geometry: { type: 'Polygon', coordinates: [vierkant(4.35, 4.352), ...gaten] },
  properties: { relatieve_hoogteligging: 0, ...properties },
});
const DELFT = { lat: 52, lng: 4.35 };

it('geeft wegdek met de woorden van de kaart en met gaten', () => {
  const [stoep] = maakWegdelen(DELFT, [
    object({ functie: 'voetpad', fysiek_voorkomen: 'open verharding', plus_fysiek_voorkomen: 'tegels' }, vierkant(4.3505, 4.351)),
  ]);
  expect(stoep).toMatchObject({ soort: 'voetgebied', verharding: 'tegels', functie: 'voetpad', oppervlak: 'tegels', hoogte: 0 });
  expect(stoep!.randen).toHaveLength(2);
});

it('verdeelt wegen: wat geen wegdek is staat bij het terrein, en niets staat dubbel', () => {
  const wegen = ['voetpad', 'spoorbaan', 'voetpad op trap'].map((functie) => object({ functie }));
  const groen = object({ fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'waardeOnbekend' });
  const tunnel = object({ fysiek_voorkomen: 'erf', relatieve_hoogteligging: -1 });
  expect(maakWegdelen(DELFT, wegen).map(({ functie }) => functie)).toEqual(['voetpad']);
  const terrein = maakTerreindelen(DELFT, { begroeid: [groen], onbegroeid: [tunnel], weg: wegen });
  expect(terrein.map((deel) => [deel.laag, deel.functie, deel.oppervlak])).toEqual([
    ['begroeid', null, 'groenvoorziening'],
    ['weg', 'spoorbaan', null],
    ['weg', 'voetpad op trap', null],
  ]);
});
