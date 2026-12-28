import { expect, test } from 'vitest';
import { kleurOp } from './fase';

const op = (beurt: 0 | 1, sec: number, soort: 'auto' | 'voet' = 'auto') => kleurOp({ kruising: 3, beurt, soort }, sec);
const seconden = Array.from({ length: 680 }, (_, i) => i / 10);

test('kruisende richtingen mogen nooit tegelijk rijden of lopen, en iedereen komt aan de beurt', () => {
  for (const [a, b] of [['auto', 'auto'], ['auto', 'voet'], ['voet', 'auto'], ['voet', 'voet']] as const) {
    expect(seconden.filter((sec) => op(0, sec, a) !== 'rood' && op(1, sec, b) !== 'rood')).toEqual([]);
  }
  for (const beurt of [0, 1] as const) expect(new Set(seconden.map((sec) => op(beurt, sec)))).toEqual(new Set(['groen', 'geel', 'rood']));
});

test('na groen komt geel en dan rood, en een voetganger heeft geen geel', () => {
  const rij = seconden.map((sec) => op(0, sec)).filter((kleur, i, alle) => kleur !== alle[i - 1]).join(' ');
  expect(rij).toContain('groen geel rood groen');
  expect(rij).not.toMatch(/groen rood|rood geel|geel groen/);
  expect(seconden.some((sec) => op(0, sec, 'voet') === 'geel')).toBe(false);
});
