import { expect, test } from 'vitest';
import { doelen, TAKEN, type Trek } from './keuzes';
import { actief, geluk, hoofdstukken, profiel, punten, verwerk, wensen } from './voortgang';

const keuze: Trek[] = ['Leergierig', 'Sportief', 'Creatief'];
const start = () => profiel(keuze, 'De eeuwige student', null);

test('drie verschillende eigenschappen geven drie actieve wensen', () => {
  expect(() => profiel(['Sportief', 'Sportief', 'Creatief'], 'De local', null)).toThrow();
  expect(wensen(start()).map((w) => w.taak)).toEqual(['studie', 'fiets', 'piano']);
});

test('alleen open taken tellen mee en een beloning kan niet dubbel worden opgehaald', () => {
  const bezig = verwerk(start(), { studie: 1, top: 1, fiets: 120 });
  expect(punten(bezig)).toBe(100);
  expect(wensen(bezig)[0]?.taak).toBe('lezen');
  expect(wensen(bezig)[1]?.aantal).toBe(120);
  const verder = verwerk(bezig, { studie: 1, bar: 1, bieb: 1 });
  expect(punten(verder)).toBe(750);
  expect(hoofdstukken(verder)[1]?.missies[0]?.klaar).toBe(false);
  const ander = profiel(keuze, 'De local', verder);
  const terug = profiel(keuze, 'De eeuwige student', ander);
  expect(verwerk(terug, { studie: 1 })).toBe(terug);
  expect(punten(terug)).toBe(750);
});

test.each(doelen)('%s heeft twee haalbare hoofdstukken en een eenmalige eindbeloning', (doel) => {
  let leven = profiel(keuze, doel, null);
  const alles = Object.fromEntries(Object.entries(TAKEN).map(([naam, taak]) => [naam, taak[1]]));
  leven = verwerk(leven, alles);
  expect(hoofdstukken(leven).map((h) => h.klaar)).toEqual([true, false]);
  leven = verwerk(leven, alles);
  expect(actief(leven)).toHaveLength(0);
  expect(punten(leven)).toBe(4100);
  expect(verwerk(leven, alles)).toBe(leven);
});

test('geluk reageert op behoeften, beweging en beloningen zonder punten af te nemen', () => {
  const leven = start();
  const af = verwerk(leven, { studie: 1 });
  const voel = (energie: number, honger: number, fit: number) => geluk({ ...af, dag: { ...af.dag, energie, honger, fit } }).waarde;
  expect(geluk(af).waarde).toBeGreaterThan(geluk(leven).waarde);
  expect(voel(80, 20, 0)).toBeGreaterThan(voel(10, 20, 0));
  expect(voel(80, 20, 0)).toBeGreaterThan(voel(80, 90, 0));
  expect(voel(80, 20, 100)).toBeGreaterThan(voel(80, 20, 0));
  expect(punten(af)).toBe(100);
});
