import { expect, it } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { ligtIn, maakProjectie } from '../../spoor/wereld';
import { legVloeren, maakNavigatie, vloerenVanPlattegrond } from '../index';
import { maakStroken, type Punt3 } from '../vloeren/stroken';
import utrecht from './utrecht.json';

/** Een pad dat vlak begint, steil omhoog gaat en weer vlak eindigt. */
const PAD: Punt3[] = [[0, 0, 0], [10, 0, 0], [18, 3, 0], [28, 3, 0]];

it('bij een knik in een schuin pad ligt geen drempel', () => {
  const vloeren = maakStroken(PAD, { id: 'pad', soort: 'gang', breedte: 4, overlap: 2, verboden: () => false });
  let samen = 0;
  for (let x = -3; x < 32; x += 0.23) {
    for (let z = -3; z < 3; z += 0.23) {
      const hoogtes = vloeren.filter(({ vlak }) => ligtIn([x, z], vlak)).map(({ hoogte }) => hoogte(x, z));
      if (hoogtes.length < 2) continue;
      samen++;
      expect(Math.max(...hoogtes) - Math.min(...hoogtes), `${x}, ${z}`).toBeLessThan(0.01);
    }
  }
  expect(samen).toBeGreaterThan(100);
  const navigatie = maakNavigatie({ vloeren });
  expect(navigatie.route({ x: 1, y: 0, z: 0 }, { x: 27, y: 3, z: 0 })).not.toBeNull();
});

it('in hapjes komen er dezelfde vloeren uit als in één keer', () => {
  const kaart = utrecht as unknown as Plattegrond;
  const naar = maakProjectie(kaart.station);
  const plat = ({ vloeren, ...rest }: ReturnType<typeof vloerenVanPlattegrond>) =>
    ({ ...rest, vloeren: vloeren.map((vloer) => ({ ...vloer, hoogte: vloer.vlak.map(([x, z]) => vloer.hoogte(x, z)) })) });
  const werk = legVloeren(kaart, naar);
  let [stap, happen] = [werk.next(), 0];
  for (; !stap.done; happen++) stap = werk.next();
  expect(happen).toBeGreaterThan(100);
  expect(plat(stap.value)).toEqual(plat(vloerenVanPlattegrond(kaart, naar)));
});

it('legt ook een wenteltrap neer die precies boven zijn begin eindigt', () => {
  const rond: Punt3[] = [[0, 0, 0], [2, 1, 0], [2, 2, 2], [0, 3, 2], [0, 4, 0]];
  const treden = maakStroken(rond, { id: 'wentel', soort: 'trap', breedte: 1.2, overlap: 0.3, verboden: () => false });
  const hoog = treden.flatMap(({ vlak, hoogte }) => vlak.map(([x, z]) => hoogte(x, z)));
  expect([Math.min(...hoog), Math.max(...hoog)]).toEqual([0, 4]);
});
