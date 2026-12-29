import { expect, test } from 'vitest';
import { WITTE } from '@/lib/3d/piano/maten';
import { ALLE_LIEDJES, melodieVan } from '@/lib/3d/piano/liedjes';
import { legOm, lettersVoor, MIDDEN, pasOpBreedte, schuif, toetsenIn, toetsOp } from './bereik';

const tonen = (bereik: Parameters<typeof toetsenIn>[0]) => toetsenIn(bereik).map(({ toets }) => toets);

test('een telefoon toont een octaaf met brede toetsen, een groter scherm anderhalf', () => {
  expect(tonen(pasOpBreedte(MIDDEN, 390))).toEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72]);
  expect(pasOpBreedte(MIDDEN, 320).wit).toBe(8);
  expect(tonen(pasOpBreedte(MIDDEN, 700)).at(-1)).toBe(79);
});

test('lager en hoger blijven op de piano', () => {
  let bereik = pasOpBreedte(MIDDEN, 390);
  for (let i = 0; i < 9; i++) bereik = schuif(bereik, 1);
  expect(tonen(bereik).at(-1)).toBe(108);
  for (let i = 0; i < 9; i++) bereik = schuif(bereik, -1);
  expect(tonen(bereik)[0]).toBe(21);
});

test('elke plek op het toetsenbord hoort bij de toets die je daar ziet', () => {
  const bereik = { begin: MIDDEN, wit: 8 };
  for (const { toets, zwart, plek } of toetsenIn(bereik)) expect(toetsOp(bereik, plek, zwart ? 0.3 : 0.9)).toBe(toets);
  expect(toetsOp(bereik, 1 / 8, 0.3)).toBe(61);
  expect(toetsOp(bereik, 1 / 8 - 0.01, 0.9)).toBe(60);
  expect(toetsOp(bereik, -0.01, 0.5)).toBeNull();
  for (let x = 0; x < 1; x += 0.013) expect(toetsOp(bereik, x, 0.8)).not.toBeNull();
});

test('elk liedje past er helemaal op, ook op een smalle telefoon, met toetsen van minstens 24 breed', () => {
  for (const lied of ALLE_LIEDJES) {
    const melodie = melodieVan(lied).map(({ toets }) => toets);
    for (const px of [320, 390, 700]) {
      const bereik = legOm(melodie, pasOpBreedte(MIDDEN, px).wit);
      expect(tonen(bereik), lied.id).toEqual(expect.arrayContaining(melodie));
      expect(px / bereik.wit, lied.id).toBeGreaterThan(24);
      // Ook met de letters van een computer is elke noot te spelen.
      expect([...lettersVoor(bereik).values()], lied.id).toEqual(expect.arrayContaining(melodie));
    }
  }
  for (const toets of [21, 22, 107, 108]) expect(tonen(legOm([toets], 8))).toContain(toets);
});

test('elke letter is een andere toets, en de letters van het midden beginnen bij de C', () => {
  const letters = lettersVoor({ begin: MIDDEN, wit: 12 });
  expect(letters.get('KeyA')).toBe(60);
  expect(letters.get('KeyW')).toBe(61);
  expect(letters.has('KeyR')).toBe(false);
  expect(new Set(letters.values()).size).toBe(letters.size);
  expect(WITTE).toHaveLength(52);
});
