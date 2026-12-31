import { expect, test } from 'vitest';
import { maakVliegbezem } from './bezem';

const LUCHT = { x: 10, y: 40, z: -5, hoek: Math.PI / 2, snelheid: 8, gebaar: 'vliegen' as const };

test('in de lucht zit je op de bezem, met je handen voor je aan de steel', () => {
  const bezem = maakVliegbezem();
  const { fiets, gebaar } = bezem.ververs(LUCHT, 0.1, true);
  expect(bezem.beeld.visible).toBe(true);
  expect(gebaar).toBe('fietsen');
  const { handen, zadel, voeten } = fiets!.greep;
  // Je kijkt naar het oosten: je handen zijn oostelijker dan je zadel en je voeten er juist achter.
  for (const hand of handen) expect(hand.x - zadel.x).toBeGreaterThan(0.3);
  for (const voet of voeten) {
    expect(voet.x).toBeLessThan(zadel.x);
    expect(voet.y).toBeLessThan(zadel.y);
  }
  bezem.opruimen();
});

test('ben je geland, dan is de bezem even later weg en loop je gewoon', () => {
  const bezem = maakVliegbezem();
  bezem.ververs(LUCHT, 1, true);
  const staand = { ...LUCHT, y: 0, snelheid: 0, gebaar: 'staan' as const };
  expect(bezem.ververs(staand, 0.1, true)).toBe(staand);
  bezem.ververs(staand, 1, true);
  expect(bezem.beeld.visible).toBe(false);
  bezem.opruimen();
});
