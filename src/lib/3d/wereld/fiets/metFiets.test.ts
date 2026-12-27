import { expect, test, vi } from 'vitest';
import type { Bedienbaar } from '../typen';
import { metFiets } from './metFiets';

test('met een fiets bij je stap je niet in, en hoor je waarom', () => {
  const [stapIn, meld] = [vi.fn(), vi.fn()];
  const deur: Bedienbaar = {
    id: 'deur', naam: 'Bus 61', bereik: 2, plek: () => ({ x: 0, y: 1, z: 0 }),
    handelingen: () => [{ id: 'instappen', naam: 'Instappen', doe: stapIn }],
  };
  const [ding] = metFiets([deur], meld);
  const [knop] = ding!.handelingen();
  expect(knop!.naam).toBe('Instappen');
  knop!.doe();
  expect(stapIn).not.toHaveBeenCalled();
  expect(meld).toHaveBeenCalledWith('Een fiets mag niet mee in de bus of tram. Zet eerst je fiets neer.');
});
