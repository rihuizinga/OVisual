import { describe, expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { meetKaart } from '../meetKaart';
import { laadKaart, type Proefcode } from '../proef/laad';
import { verdeelSporen } from './spoornummers';

const vak = (x0: number, z0: number, x1: number, z1: number): Punt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

describe('welk spoor bij welk perron hoort', () => {
  /** Spoor 1 en 2 naast elkaar, met aan elke kant een perron. */
  const lijnen: Punt[][] = [[[-300, 0], [300, 0]], [[-300, 4], [300, 4]]];
  const perrons = [vak(-100, -8, 100, -1.7), vak(-100, 5.7, 100, 12)];
  const borden = [{ nummer: '1', plek: [0, 0] as Punt }, { nummer: '2', plek: [0, 4] as Punt }];

  test('het spoor ernaast telt niet mee, ook al hangt het bordje dichtbij', () => {
    expect(verdeelSporen(perrons, borden, lijnen)).toEqual([['1'], ['2']]);
  });

  test('een perron in twee stukken krijgt op elk stuk het nummer', () => {
    const stukken = [vak(-100, -8, -20, -1.7), vak(-15, -8, 100, -1.7)];
    expect(verdeelSporen(stukken, borden, lijnen)).toEqual([['1'], ['1']]);
  });

  test('heet hetzelfde spoor verderop anders, dan geldt het dichtste bordje', () => {
    const verderop = [vak(-100, -8, -20, -1.7), vak(20, -8, 100, -1.7)];
    const ab = [{ nummer: '1a', plek: [-60, 0] as Punt }, { nummer: '3', plek: [60, 0] as Punt }];
    expect(verdeelSporen(verderop, ab, lijnen)).toEqual([['1a'], ['3']]);
  });

  test('ligt er geen spoor langs een perron, dan telt het dichtste perron bij het bordje', () => {
    expect(verdeelSporen(perrons, [{ nummer: '9', plek: [0, -9] }], [])).toEqual([['9'], []]);
  });
});

test.each<[Proefcode, string[]]>([
  ['GV', ['1', '3,4', '5,6']],
  ['DTCP', ['1,2', '3,4']],
  ['SDM', ['', '1', '2,3', '5']],
  ['RTD', ['11,12', '13,14', '15', '15,16', '2', '3,4', '6,7', '8,9']],
])('%s: elk groot perron noemt alleen de sporen die ernaast liggen', (code, verwacht) => {
  const { perrons } = meetKaart(laadKaart(code).plattegrond)!;
  const groepen = new Set(perrons.filter(({ klein }) => !klein).map(({ sporen }) => sporen.join()));
  expect([...groepen].toSorted()).toEqual(verwacht);
});
