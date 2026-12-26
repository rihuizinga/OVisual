import { expect, test } from 'vitest';
import { maakNepAudio } from '../nepAudio';
import { piek, rms } from './dsp';
import { KLANKNAMEN, maakKlank, maakVoorraad, recept } from './voorraad';

test.each(KLANKNAMEN)('%s is hoorbaar, klopt overal en klipt niet', (naam) => {
  const golf = maakKlank(naam);
  expect(golf.every(Number.isFinite)).toBe(true);
  expect(piek(golf)).toBeLessThan(0.96);
  expect(rms(golf)).toBeGreaterThan(0.01);
  const midden = golf.reduce((som, x) => som + x, 0) / golf.length;
  expect(Math.abs(midden)).toBeLessThan(0.01);
});

test('lussen hebben geen naad en korte klanken beginnen en eindigen stil', () => {
  for (const naam of KLANKNAMEN) {
    const golf = maakKlank(naam);
    if (recept(naam).lus) {
      let stap = 0;
      for (let i = 1; i < golf.length; i++) stap = Math.max(stap, Math.abs(golf[i]! - golf[i - 1]!));
      expect(Math.abs(golf[0]! - golf.at(-1)!), naam).toBeLessThanOrEqual(stap);
    } else {
      expect(Math.abs(golf[0]!), naam).toBeLessThan(0.01);
      expect(Math.abs(golf.at(-1)!), naam).toBeLessThan(0.01);
    }
  }
});

test('wacht op de achtergrond, en rekent zelf verder als die stopt', () => {
  const { ctx } = maakNepAudio();
  let bezig = true;
  const voorraad = maakVoorraad(ctx, { klaar: () => (bezig ? [['liftbel', maakKlank('liftbel')]] : []), bezig: () => bezig });
  expect(voorraad.heeft(['liftbel', 'poortje'])).toBe(false);
  voorraad.werk();
  expect(voorraad.heeft(['liftbel'])).toBe(true);
  expect(voorraad.heeft(['poortje'])).toBe(false);
  bezig = false;
  voorraad.werk();
  expect(voorraad.heeft(['poortje'])).toBe(true);
});
