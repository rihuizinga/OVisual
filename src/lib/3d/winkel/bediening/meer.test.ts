import { expect, test } from 'vitest';
import { maakMeer } from './meer';

const lijst = (...ids: string[]) => ids.map((id) => ({ id, naam: id, doe: () => undefined }));

test('nooit meer dan drie knoppen, en met Meer komt alles langs', () => {
  const [meer, kaart] = [maakMeer(), lijst('a', 'b', 'c', 'd', 'e')];
  const gezien: string[][] = [];
  for (let keer = 0; keer < 4; keer++) {
    const nu = meer(kaart);
    gezien.push(nu.map(({ id }) => id));
    nu.at(-1)!.doe();
  }
  expect(gezien).toEqual([['a', 'b', 'meer'], ['c', 'd', 'meer'], ['e', 'meer'], ['a', 'b', 'meer']]);
});

test('drie knoppen passen gewoon, en iets nieuws staat meteen vooraan in beeld', () => {
  const meer = maakMeer();
  expect(meer(lijst('a', 'b', 'c'))).toHaveLength(3);
  meer(lijst('a', 'b', 'c', 'd')).at(-1)!.doe();
  expect(meer(lijst('a', 'b', 'c', 'd'))[0]!.id).toBe('c');
  expect(meer(lijst('betaal', 'a', 'b', 'c', 'd'))[0]!.id).toBe('betaal');
});
