import { expect, test } from 'vitest';
import { highlights, kiesLabels } from './highlights';

test('alleen highlights, met beide kerken, de rondvaart, de bieb en twee scholen', () => {
  expect(highlights.map(p => p.naam)).toEqual(expect.arrayContaining([
    'Oude Kerk', 'Nieuwe Kerk', 'Rondvaart', 'TU Library',
    'Stanislascollege Westplantsoen', 'Stanislascollege Krakeelpolderweg',
  ]));
  expect(highlights.every(p => ['kerk', 'school', 'uitje', 'plein'].includes(p.soort))).toBe(true);
  expect(highlights.filter(p => p.soort === 'school')).toHaveLength(2);
});

test('mobiel maximaal vier korte lijnen, samenvallende plekken krijgen één label', () => {
  const punten = highlights.map((_, index) => ({ index, x: .6, y: .5, afstand: 100 ** 2 }));
  const kies = () => kiesLabels(punten, 353, 606, () => 120);
  expect(kies()).toHaveLength(1);
  punten.forEach((punt, i) => { punt.x = i % 2 ? .75 : .25; punt.y = .4 + Math.floor(i / 2) * .2; });
  expect(kies()).toHaveLength(4);
  expect(kies().every(v => Math.abs(v.y - v.top) <= 82)).toBe(true);
  punten.forEach(p => { p.afstand = 2500 ** 2; });
  expect(kies()).toHaveLength(0);
});
