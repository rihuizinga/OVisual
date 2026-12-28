import { describe, expect, test } from 'vitest';
import type { Pandkenmerk, Tegelvorm } from '../typen';
import { verwerkTegel } from '../verwerkTegel';
import { legVoorgevelVlak } from './legVlak';

const BAG = '0503100000000001';

/** Huis van 6 bij 10 meter met de goot op 5 en de nok op 8 meter, langs de x-as. De voorkant kijkt naar het zuiden. */
function maakHuis(bouwjaar: number): Tegelvorm {
  const hoeken = [
    [0, 0, 0], [10, 0, 0], [10, 0, 6], [0, 0, 6], [0, 5, 0], [10, 5, 0], [10, 5, 6], [0, 5, 6], [0, 8, 3], [10, 8, 3],
  ];
  const vlakken = [
    [3, 2, 6], [3, 6, 7], [1, 0, 4], [1, 4, 5], [2, 1, 5], [2, 5, 6], [6, 5, 9], [0, 3, 7], [0, 7, 4], [4, 7, 8],
    [7, 6, 9], [7, 9, 8], [5, 4, 8], [5, 8, 9],
  ];
  return {
    plek: Float32Array.from(vlakken.flat().flatMap((h) => hoeken[h]!)),
    index: Uint32Array.from({ length: vlakken.length * 3 }, (_, i) => i),
    gebouw: new Uint16Array(vlakken.length * 3), panden: [{ bag: BAG, bouwjaar, glasdak: false }],
  };
}

/** Wat er voor de voorgevel (z = 6) uitsteekt. Elk huis heeft al een smalle dakgoot van 20 centimeter; die telt niet mee. */
function steektUit(bouwjaar: number, kenmerk?: Pandkenmerk) {
  const { plek } = verwerkTegel(maakHuis(bouwjaar), { kenmerken: kenmerk ? { [BAG]: kenmerk } : {}, kaart: [], foto: null });
  const punten = Array.from({ length: plek.length / 3 }, (_, i) => ({ y: plek[i * 3 + 1]!, uit: plek[i * 3 + 2]! - 6 }));
  return punten.filter(({ uit }) => uit > 0.25);
}

describe('voorgevel van een huis uit 1920 tot 1945', () => {
  const uit = steektUit(1932, { voor: [0], herkomst: 'geschat' });

  test('heeft een goot onder de dakrand en een luifel boven de deur', () => {
    expect(uit.some(({ y }) => y > 4.7 && y < 5.1)).toBe(true);
    expect(uit.some(({ y }) => y > 2.4 && y < 2.8)).toBe(true);
  });

  test('heeft geen stoep, en steekt nergens ver over straat', () => {
    expect(uit.every(({ y, uit: ver }) => y > 2.4 && ver < 0.7)).toBe(true);
  });

  test('komt er niet bij een nieuwer huis, en niet als we de voorkant niet kennen', () => {
    expect(steektUit(1965, { voor: [0], herkomst: 'geschat' })).toEqual([]);
    expect(steektUit(1932)).toEqual([]);
  });
});

test('een verspringend stuk gevel krijgt ook de dakrand van de rest, zodat er geen punt onder de goot uitsteekt', () => {
  // Links een gevel van 6 meter breed op z = 0; rechts een smal stuk dat 0,6 meter naar voren springt, met een lagere dakrand.
  const vlak = (x0: number, x1: number, z: number, hoog: number) =>
    [[x0, 0, z], [x1, 0, z], [x1, hoog, z], [x0, 0, z], [x1, hoog, z], [x0, hoog, z]];
  const plek = Float32Array.from([...vlak(0, 6, 0, 5), ...vlak(6, 9, 0.6, 4.4)].flat());
  const index = Uint32Array.from({ length: 12 }, (_, i) => i);
  expect(legVoorgevelVlak({ plek, index }, [0, 3, 6, 9], 0)).toBe(true);
  const hoogten = Array.from({ length: 12 }, (_, i) => plek[i * 3 + 1]!);
  expect(new Set(hoogten)).toEqual(new Set([0, 5]));
  expect(Array.from({ length: 12 }, (_, i) => plek[i * 3 + 2]!).every((z) => Math.abs(z) < 0.01)).toBe(true);
});
