import { expect, test } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { isDubbelganger } from './gelijkenis';
import { maakKleerkast } from './kleerkast';

test.each([true, false])('bijna niemand loopt er hetzelfde bij als een ander (koud: %s)', (koud) => {
  for (const zaad of [1, 2, 3, 4, 5]) {
    const kast = maakKleerkast(60, koud, maakGemengdToeval(zaad));
    const mensen = Array.from({ length: 48 }, () => kast.pak('gewoon'));
    const dubbel = mensen.filter((een, i) => mensen.slice(i + 1).some((ander) => isDubbelganger(een, ander)));
    expect(dubbel.length).toBeLessThanOrEqual(3);
  }
});

test('wie teruggaat, kan later weer komen', () => {
  const kast = maakKleerkast(4, true, maakGemengdToeval(2));
  const [eerste, tweede] = [kast.pak('kind'), kast.pak('kind')];
  expect(tweede).not.toBe(eerste);
  kast.geefTerug(eerste);
  expect(kast.pak('kind')).toBe(eerste);
});
