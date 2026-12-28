import { expect, test } from 'vitest';
import { onderKaartje } from './strook';

function maak(metKaartje: boolean) {
  const ruimte = document.createElement('div');
  if (!metKaartje) return ruimte;
  ruimte.innerHTML = '<button data-kaartje></button>';
  ruimte.firstElementChild!.getBoundingClientRect = () => new DOMRect(12, 70, 88, 88);
  return ruimte;
}

test('knoppen die over het kaartje zouden hangen, komen eronder; ernaast of lager blijven ze staan', () => {
  const ruimte = maak(true);
  expect(onderKaartje(ruimte, 20, 80)).toBe(168);
  expect(onderKaartje(ruimte, 120, 80)).toBe(80);
  expect(onderKaartje(ruimte, 20, 300)).toBe(300);
  expect(onderKaartje(maak(false), 20, 80)).toBe(80);
});
