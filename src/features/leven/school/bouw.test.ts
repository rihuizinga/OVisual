import { expect, test } from 'vitest';
import { gebouw, vrij, ruimte, type Grens, type Bouw } from './bouw';
import { gevel } from './gevel';
import { hal } from './hal';
import { lokalen } from './lokalen';
import { medewerkers } from './medewerkers';
import { werkplaats } from './werkplaats';

function muren(...delen: ((b: Bouw) => void)[]) {
  const grenzen: Grens[] = [];
  const bouw: Bouw = {
    tekst() {},
    blok(x, y, z, w, h, d, _kleur, vast = false, ry = 0) {
      if (vast && y - h / 2 < 1.8 && y + h / 2 > .08)
        grenzen.push({ x, z, bx: w / 2, bz: d / 2, c: Math.cos(ry), s: Math.sin(ry) });
    },
  };
  for (const deel of delen) deel(bouw);
  return grenzen;
}

function pad(g: Grens[], x: number, z: number, eindX: number, eindZ: number) {
  const n = Math.ceil(10 * Math.hypot(eindX - x, eindZ - z));
  for (let i = 0; i <= n; i++) {
    const a = x + (eindX - x) * i / n;
    const b = z + (eindZ - z) * i / n;
    if (!vrij(g, a, b)) throw new Error('Geblokkeerd op ' + a + ', ' + b);
  }
}

test('Westplantsoen vanaf het plein tot het bord, de kantine en de koffiehoek', () => {
  const g = muren(gebouw, gevel, hal, lokalen, medewerkers);
  pad(g, 0, 21, 0, -46);
  for (const z of [-17, -23, -29]) for (const s of [-1, 1]) pad(g, 0, z, 11 * s, z);
  pad(g, 0, -42.6, 9, -42.6);
  pad(g, 0, -45, 7.3, -45);
  pad(g, 7.3, -45, 7.3, -51);
  pad(g, 7.3, -51, 9, -51);
  expect(ruimte({ x: 9, z: -51 })).toBe('Medewerkerskamer');
  expect(vrij(g, 4, 0)).toBe(false);
  expect(vrij(g, 2, -15)).toBe(false);
});
test('Pootstraat via de binnenplaats linksaf tot bij de radio', () => {
  const g = muren(werkplaats);
  pad(g, 0, 21, 0, 5);
  pad(g, 0, 5, -11, 5);
  expect(vrij(g, 4, 16)).toBe(false);
  expect(vrij(g, -4, 7)).toBe(false);
});
