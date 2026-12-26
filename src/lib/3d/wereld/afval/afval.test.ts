import { expect, test } from 'vitest';
import { maakAfval } from './afval';
import { volgendeKlus } from './schoonmaakronde';

const op = (x: number, y = 0) => ({ x, y, z: 0 });

test('je raapt iets op, houdt één ding vast en gooit het in de goede bak', () => {
  const afval = maakAfval();
  afval.zetBak({ id: 'papier', soort: 'papier', plek: op(5), ruimte: 10 });
  const krant = afval.laatVallen('krant', op(1));
  const blikje = afval.laatVallen('blikje', op(1.2));
  expect(afval.dichtbij(op(0))?.id).toBe(krant);
  expect(afval.pak(krant, 'ik')).toBe(true);
  expect(afval.pak(blikje, 'ik')).toBe(false);
  expect(afval.gooiWeg('ik', 'papier')).toBe('goed');
  expect(afval.pak(blikje, 'ik')).toBe(true);
  expect(afval.gooiWeg('ik', 'papier')).toBe('verkeerde bak');
  expect(afval.liggend()).toHaveLength(0);
});

test('afval op een andere verdieping pak je niet op', () => {
  const afval = maakAfval();
  afval.laatVallen('beker', op(0, 6));
  expect(afval.dichtbij(op(0, 0))).toBeNull();
});

test('een volle bak weigert, en na het legen past het weer', () => {
  const afval = maakAfval();
  afval.zetBak({ id: 'bak', plek: op(2), ruimte: 1 });
  for (const wie of ['a', 'b']) afval.pak(afval.laatVallen('beker', op(0)), wie);
  expect(afval.gooiWeg('a', 'bak')).toBe('goed');
  expect(afval.gooiWeg('b', 'bak')).toBe('vol');
  expect(afval.inHand('b')).not.toBeNull();
  afval.leeg('bak');
  expect(afval.gooiWeg('b', 'bak')).toBe('goed');
});

test('een schoonmaker ruimt alles op en gaat daarna dweilen', () => {
  const afval = maakAfval();
  afval.zetBak({ id: 'bak', plek: op(10), ruimte: 3 });
  for (let i = 0; i < 8; i++) afval.laatVallen(i % 2 ? 'krant' : 'beker', op(i * 4));
  let plek = op(0);
  const gedaan: string[] = [];
  for (let i = 0; i < 60; i++) {
    const klus = volgendeKlus('sara', plek, afval, [op(3), op(20)], i)!;
    plek = klus.plek;
    gedaan.push(klus.soort);
    if (klus.soort === 'oprapen') afval.pak(klus.stukje, 'sara');
    if (klus.soort === 'weggooien') afval.gooiWeg('sara', klus.bak);
    if (klus.soort === 'legen') afval.leeg(klus.bak);
  }
  expect(afval.liggend()).toHaveLength(0);
  expect(gedaan).toContain('legen');
  expect(gedaan.at(-1)).toBe('dweilen');
});
