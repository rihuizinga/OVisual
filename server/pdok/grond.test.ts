// @vitest-environment node
import { expect, it } from 'vitest';
import { maakGrond } from './grond.ts';
import type { Wegobject } from '../../src/lib/wegen/wegdelen.ts';

const vierkant = (van: number, tot: number): [number, number][] => [[van, 52], [tot, 52], [tot, 52.001], [van, 52.001], [van, 52]];
const object = (properties: Partial<Wegobject['properties']>, ...gaten: [number, number][][]): Wegobject => ({
  geometry: { type: 'Polygon', coordinates: [vierkant(4.35, 4.352), ...gaten] },
  properties: { relatieve_hoogteligging: 0, ...properties },
});
const DELFT = { lat: 52, lng: 4.35 };

it('geeft wegdek met de woorden van de kaart en met gaten', () => {
  const eigenschappen = { functie: 'voetpad', fysiek_voorkomen: 'open verharding', plus_fysiek_voorkomen: 'tegels' };
  const weg = [object(eigenschappen, vierkant(4.3505, 4.351))];
  const [stoep] = maakGrond(DELFT, { weg }).wegdelen;
  expect(stoep).toMatchObject({ soort: 'voetgebied', verharding: 'tegels', functie: 'voetpad', oppervlak: 'tegels', hoogte: 0 });
  expect(stoep!.randen).toHaveLength(2);
});

it('verdeelt wegen: wat geen wegdek is staat bij het terrein, en niets staat dubbel', () => {
  const wegen = ['voetpad', 'spoorbaan', 'voetpad op trap'].map((functie) => object({ functie }));
  const groen = object({ fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'waardeOnbekend' });
  const tunnel = object({ fysiek_voorkomen: 'erf', relatieve_hoogteligging: -1 });
  const { wegdelen, terrein } = maakGrond(DELFT, { begroeid: [groen], onbegroeid: [tunnel], weg: wegen });
  expect(wegdelen.map(({ functie }) => functie)).toEqual(['voetpad']);
  expect(terrein.map((deel) => [deel.laag, deel.functie, deel.oppervlak])).toEqual([
    ['begroeid', null, 'groenvoorziening'],
    ['weg', 'spoorbaan', null],
    ['weg', 'voetpad op trap', null],
  ]);
});

it('houdt bruggen op hun eigen hoogte en noemt water en overkappingen bij naam', () => {
  const { terrein } = maakGrond(DELFT, {
    water: [object({ type: 'waterloop' })], pand: [object({ type: 'overkapping', relatieve_hoogteligging: 1 })],
  });
  expect(terrein.map((deel) => [deel.laag, deel.functie, deel.hoogte])).toEqual([['water', 'waterloop', 0], ['pand', 'overkapping', 1]]);
});

it('geeft stoep en gras precies dezelfde grens, ook met een kronkel erin', () => {
  // Een grens van zuid naar noord met punten die soms wel en soms niet wegvallen; het gras heeft er aan het eind een hoek bij.
  const grens = Array.from({ length: 21 }, (_, i): [number, number] => [4.35 + Math.sin(i) * 0.000003, 52 + i * 0.00001]);
  const vlak = (rest: [number, number][]) => ({ type: 'Polygon' as const, coordinates: [[...rest, rest[0]!]] });
  const stoep = { ...object({ functie: 'voetpad' }), geometry: vlak([...grens, [4.349, 52.0002], [4.349, 52]]) };
  const gras = { ...object({}), geometry: vlak([[4.351, 52], [4.3512, 52.0001], [4.351, 52.0002], ...[...grens].reverse()]) };
  const { wegdelen, terrein } = maakGrond(DELFT, { weg: [stoep], begroeid: [gras] });
  const langsGrens = (randen: readonly (readonly (readonly number[])[])[]) =>
    [...new Set(randen[0]!.filter(([, lng]) => Math.abs(lng! - 4.35) < 0.0001).map(String))].sort();
  expect(langsGrens(wegdelen[0]!.randen).length).toBeGreaterThan(3);
  expect(langsGrens(wegdelen[0]!.randen).length).toBeLessThan(21);
  expect(langsGrens(wegdelen[0]!.randen)).toEqual(langsGrens(terrein[0]!.randen));
});
