import { expect, test } from 'vitest';
import { krijgtStraten } from './metStraten';

const [KAAL, GEBOUW] = [{ vervangt: [] }, { vervangt: [[]] }];

test('echte straten liggen bij een uitgewerkt gebouw, en verder alleen waar we ze hebben nagelopen', () => {
  expect(krijgtStraten('DT', GEBOUW)).toBe(true);
  for (const code of ['GV', 'GVC']) expect(krijgtStraten(code, KAAL)).toBe(true);
  for (const code of ['RTD', 'SDM', 'LEDN', 'DTCP']) expect(krijgtStraten(code, KAAL)).toBe(false);
});
