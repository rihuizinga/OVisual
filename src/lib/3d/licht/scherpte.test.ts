import { expect, test } from 'vitest';
import { maakScherpte } from './scherpte';

type Tempo = number | ((scherpte: number, beeld: number) => number);

function speel(begin: number, tempo: Tempo, beelden: number, vlot = true) {
  const meet = maakScherpte(begin);
  const uit: number[] = [];
  let nu = 0;
  for (let i = 1; i <= beelden; i++) {
    nu += typeof tempo === 'number' ? tempo : tempo(uit.at(-1) ?? begin, i);
    const nieuw = meet(nu, vlot);
    if (nieuw !== null) uit.push(nieuw);
  }
  return uit;
}

test('een snel toestel houdt het scherpste beeld', () => expect(speel(2, 17, 200)).toEqual([]));

test('een traag toestel krijgt minder pixels, maar nooit zo weinig dat borden wazig worden', () => {
  const stappen = speel(2, (scherpte) => scherpte ** 2 * 20, 400);
  expect(stappen[0]).toBeCloseTo(1.6);
  expect(Math.min(...stappen)).toBe(1.5);
});

test('ook een telefoon kan iets inleveren, en nooit minder dan een punt per punt', () => {
  const traag = (begin: number) => Math.min(...speel(begin, (scherpte) => scherpte ** 2 * 30, 400));
  expect(traag(1.5)).toBeCloseTo(1.2);
  expect(traag(1.25)).toBe(1);
});

test('maakt minder scherp het niet sneller, dan krijg je de scherpte terug en blijft dat zo', () => {
  for (const tempo of [33.4, 80]) expect(speel(2, tempo, 600)).toEqual([1.6, 2]);
});

test('was het alleen druk bij het laden, dan wordt het daarna weer scherp', () => {
  const stappen = speel(2, (scherpte, beeld) => (beeld < 30 ? scherpte ** 2 * 15 : 16), 200);
  expect(stappen.length).toBeGreaterThan(1);
  expect(stappen.at(-1)).toBe(2);
});

test('het beeld blijft niet heen en weer springen', () => {
  expect(speel(2, (scherpte) => (scherpte > 1.9 ? 30 : 16), 5000).length).toBeLessThanOrEqual(5);
});

test('stilstaan telt nooit als traag, ook niet als er elke 60 ms iets beweegt', () => {
  expect(speel(2, 60, 500, false)).toEqual([]);
  expect(speel(2, 2000, 50)).toEqual([]);
});

test('een gewoon scherm wordt niet scherper gemaakt dan het is', () => expect(speel(1, 80, 200)).toEqual([]));
