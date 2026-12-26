import { expect, test } from 'vitest';
import { laadKaart } from '../proef/laad';
import { meetKaart } from '../meetKaart';
import { zetOpSpoor } from './opSpoor';

test('een bordje voorbij het stootjuk gaat naar zijn eigen spoor, niet naar het spoor ernaast', () => {
  const sporen = [[[0, 0], [0, 200]], [[4, 30], [4, 200]]] as const;
  const [een, twee, los] = zetOpSpoor([
    { nummer: '1', plek: [0.4, 10] }, { nummer: '2', plek: [4.2, 5] }, { nummer: '3', plek: [30, 5] },
  ], sporen);
  expect(een!.plek).toEqual([0.4, 10]);
  expect(twee!.plek[0]).toBeCloseTo(4);
  expect(twee!.plek[1]).toBeCloseTo(30.5);
  expect(los!.plek).toEqual([30, 5]);
});

test('in Den Haag Centraal ligt elk spoor met een perron ernaast bij het goede perron', () => {
  const { perrons } = meetKaart(laadKaart('GVC').plattegrond)!;
  const samen = perrons.filter(({ sporen }) => sporen.length > 0).map(({ sporen }) => sporen.join('+')).toSorted();
  expect(samen).toEqual(['1', '11', '10+11', '2+3', '4+5', '6+7', '8+9'].toSorted());
});
