import { expect, test, vi } from 'vitest';
import type { Bedienbaar } from '../typen';
import { maakFietsmelding, metFiets } from './metFiets';

const maakDeur = (id: string, doe = () => {}): Bedienbaar => ({
  id, naam: 'Bus 61', bereik: 2, plek: () => ({ x: 0, y: 1, z: 0 }), handelingen: () => [{ id: 'instappen', naam: 'Instappen', doe }],
});

test('sta je met een fiets naast een busdeur, dan hoor je het één keer; wie langsloopt hoort niets', () => {
  const meld = vi.fn();
  const zeg = maakFietsmelding(meld);
  zeg([], 0);
  zeg([maakDeur('bus 1')], 1.4);
  expect(meld).not.toHaveBeenCalled();
  for (let i = 0; i < 5; i++) zeg([maakDeur('bus 1')], 0);
  expect(meld).toHaveBeenCalledTimes(1);
  zeg([maakDeur('bus 2')], 0);
  expect(meld).toHaveBeenCalledTimes(2);
});

test('met een fiets bij je stap je niet in, en hoor je waarom', () => {
  const [stapIn, meld] = [vi.fn(), vi.fn()];
  const [ding] = metFiets([maakDeur('deur', stapIn)], meld);
  const [knop] = ding!.handelingen();
  expect(knop!.naam).toBe('Instappen');
  knop!.doe();
  expect(stapIn).not.toHaveBeenCalled();
  expect(meld).toHaveBeenCalledWith('Een fiets mag niet mee in de bus of tram. Zet eerst je fiets neer.');
});
