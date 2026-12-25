// @vitest-environment node
import { expect, test } from 'vitest';
import { dienstdagMoment, vertaalTrein, type NsTrein } from './treinOpPerron.ts';

const deel = { materieelnummer: 2414, type: 'SLT 4', breedte: 500, faciliteiten: ['TOILET'], bakken: [{}, {}, {}, {}] };
const trein: NsTrein = {
  spoor: '4', lengteInMeters: 138, lengteInPixels: 1000, rijrichting: 'LINKS',
  materieeldelen: [deel, { ...deel, faciliteiten: [] }],
  perronVoorzieningen: [
    { type: 'PERRONLETTER', paddingLeft: 100, width: 200, description: 'E' },
    { type: 'LIFT', paddingLeft: 600, width: 0, description: '' },
    { type: 'IETS_NIEUWS', paddingLeft: 700, width: 0 },
  ],
};

test('rekent pixels om naar plekken op de trein', () => {
  const uitkomst = vertaalTrein(trein)!;
  expect(uitkomst.voorkant).toBe('links');
  expect(uitkomst.delen.map(({ begin, eind, toilet }) => [begin, eind, toilet])).toEqual([[0, 0.5, true], [0.5, 1, false]]);
  expect(uitkomst.perron).toEqual({
    voorzieningen: [{ soort: 'lift', positie: 0.6 }],
    vakken: [{ letter: 'E', begin: 0.1, eind: 0.3 }],
  });
});

test('meldt eerlijk als perron of trein onbekend is', () => {
  expect(vertaalTrein({ ...trein, perronVoorzieningen: undefined })?.perron).toBeNull();
  expect(vertaalTrein({ materieeldelen: [], lengteInMeters: 0 })).toBeNull();
});

test('zoekt een nachttrein op de vorige dienstdag', () => {
  // 26 december 00:09 in Nederland.
  expect(dienstdagMoment('2026-12-25T23:09:00Z')).toBe('2026-12-25T19:09:00.000Z');
});
