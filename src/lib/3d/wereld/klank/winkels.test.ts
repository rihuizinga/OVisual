import { expect, test, vi } from 'vitest';
import type { Lusbron } from '@/lib/3d/geluid/typen';
import { maakWinkelsfeer } from './winkels';

const pand = { plek: { x: 10, y: 0, z: 5, hoek: Math.PI / 2 }, breed: 6, diep: 5, hoog: 3 };

test('een winkel zoemt binnen, niet op de stoep, en het rolluik ratelt één keer', () => {
  const lussen: Lusbron[] = [];
  const speel = vi.fn();
  const weg = vi.fn();
  let open = true;
  const sfeer = maakWinkelsfeer({ speel, voegToe: (bron) => (lussen.push(bron), weg) }, [
    { soort: 'bakker', open: () => open, pand }, { soort: null, open: () => open, pand },
  ]);
  expect(lussen.map(({ soort }) => soort)).toEqual(['oven', 'barista']);
  expect(lussen[0]!.plek).toMatchObject({ x: 13 });
  const sterkte = () => (lussen[0]!.sterkte as () => number)();
  sfeer.ververs();
  expect(sterkte()).toBe(1);
  expect(speel).not.toHaveBeenCalled();
  open = false;
  sfeer.ververs();
  sfeer.ververs();
  expect(sterkte()).toBe(0);
  expect(speel).toHaveBeenCalledExactlyOnceWith('rolluik', pand.plek);
  // Rijd je weg van het station, dan zwijgt de winkel.
  sfeer.opruimen();
  expect(weg).toHaveBeenCalledTimes(2);
});
