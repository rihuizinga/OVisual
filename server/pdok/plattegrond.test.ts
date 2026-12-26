// @vitest-environment node
import { expect, test } from 'vitest';
import { betrouwbareOpgangen, maakPlattegrond, type BgtObject } from './plattegrond.ts';

const eigenschappen = { relatieve_hoogteligging: 0, eind_registratie: null, termination_date: null };
const lijn = (functie: string, lng: number, hoogte = 0): BgtObject => ({
  geometry: { type: 'LineString', coordinates: [[lng, 52], [lng, 52.01]] },
  properties: { ...eigenschappen, functie, relatieve_hoogteligging: hoogte },
});
const vlak = (extra: object, lng: number): BgtObject => ({
  geometry: { type: 'Polygon', coordinates: [[[lng, 52.004], [lng + 0.0001, 52.004], [lng, 52.006], [lng, 52.004]]] },
  properties: { ...eigenschappen, ...extra },
});

const alsMulti = (object: BgtObject): BgtObject =>
  object.geometry.type === 'Polygon'
    ? { ...object, geometry: { type: 'MultiPolygon', coordinates: [object.geometry.coordinates] } }
    : object;

test('herkent sporen, perrons per vervoersoort en trappen', () => {
  const kaart = maakPlattegrond({ lat: 52, lng: 5 }, {
    spoor: [lijn('trein', 5), lijn('tram', 5.002), lijn('sneltram', 5.001, -2), lijn('haven', 5)],
    kunstwerk: [vlak({ type: 'perron' }, 5.0001), alsMulti(vlak({ type: 'perron' }, 5.0019)), vlak({ type: 'steiger' }, 5)],
    weg: [vlak({ functie: 'voetpad op trap' }, 5), vlak({ functie: 'voetpad op trap' }, 5.02), vlak({ functie: 'voetpad' }, 5)],
    installatie: [vlak({ plus_type: 'toegangstrap' }, 5), vlak({ plus_type: 'luifel' }, 5)],
    bouwwerk: [],
  });
  expect(kaart.sporen.map(({ soort }) => soort)).toEqual(['trein', 'tram', 'metro']);
  expect(kaart.perrons.map(({ soort }) => soort)).toEqual(['trein', 'tram']);
  expect(kaart.trappen).toHaveLength(2);
  expect(kaart.sporen[0]?.lijn[0]).toEqual([52, 5]);
});

test('toont geen trap omlaag vanaf een perron onder de grond', () => {
  const plek = { lat: 52, lng: 5 };
  const opgangen = [{ laag: plek, hoog: plek, richting: 'omlaag' as const }, { laag: plek, hoog: plek, richting: 'omhoog' as const }];
  expect(betrouwbareOpgangen(opgangen, [{ hoogte: -2 }]).map(({ richting }) => richting)).toEqual(['omhoog']);
  expect(betrouwbareOpgangen(opgangen, [{ hoogte: 0 }])).toHaveLength(2);
});
