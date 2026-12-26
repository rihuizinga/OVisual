import { expect, test } from 'vitest';
import { maakOndertitels, type Gesprekstand } from './ondertitels';

test('laat een gesprek regel voor regel horen, en onderbreekt het als iemand jou aanspreekt', () => {
  const gezien: (string | undefined)[] = [];
  const meld = ({ regel }: Gesprekstand) => gezien.push(regel?.tekst);
  const ondertitels = maakOndertitels(meld, (<T,>() => ['Een', 'Twee', 'Drie'] as T));
  const wacht = (sec: number) => {
    for (let i = 0; i < sec * 10; i++) ondertitels.ververs(0.1, () => true);
  };
  wacht(7);
  expect(gezien).toEqual(['Een', 'Twee']);
  ondertitels.zeg('Kijk uit!');
  wacht(6);
  expect(gezien).toEqual(['Een', 'Twee', 'Kijk uit!', undefined]);
});
