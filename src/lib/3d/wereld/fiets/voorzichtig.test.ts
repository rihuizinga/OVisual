import { expect, test } from 'vitest';
import { maakFietser, type Rijdbaar } from '../../fiets';
import { maakDrukte } from '../../navigatie';
import type { Stuur } from '../bediening';
import { maakVoorzichtig } from './voorzichtig';

const SEC = 1 / 20;
const straat: Rijdbaar = () => ({ soort: 'straat', hoogte: 0 });
const stuur = (vooruit: number, rennen = false): Stuur => ({ opzij: 0, vooruit, rennen });

/** Rijdt naar het noorden, met iemand op `plek`; geeft terug hoe dichtbij je kwam en waar je eindigt. */
function rijd(plek: { x: number; z: number }, met: Stuur, sec: number) {
  const drukte = maakDrukte();
  drukte.zet([{ plek: { ...plek, y: 0 }, vx: 0, vz: 0 }]);
  const [voorzichtig, fietser] = [maakVoorzichtig(drukte), maakFietser({ x: 0, y: 0, z: 0, hoek: 0 })];
  let [kortst, snelstVoorbij] = [Infinity, 0];
  for (let t = 0; t < sec; t += SEC) {
    const { x, z, snelheid } = fietser.ververs(SEC, voorzichtig(SEC, fietser.stand(), met), straat);
    const ver = Math.hypot(x - plek.x, z - plek.z);
    // Tot je erlangs bent; daarna mag je weer optrekken.
    if (ver < 1 && z > plek.z) snelstVoorbij = Math.max(snelstVoorbij, snelheid);
    kortst = Math.min(kortst, ver);
  }
  return { kortst, snelstVoorbij, z: fietser.stand().z };
}

test.each([false, true])('stopt op tijd voor iemand op de weg, ook met haast: %s', (haast) => {
  const { kortst, z } = rijd({ x: 0.2, z: -40 }, stuur(1, haast), haast ? 9 : 11);
  expect(kortst).toBeGreaterThan(0.95);
  expect(z).toBeLessThan(-36);
});

test('stopt ook op tijd als je vijftig fietst', () => {
  const { kortst, z } = rijd({ x: 0.2, z: -120 }, { ...stuur(1, true), hard: true }, 12);
  expect(kortst).toBeGreaterThan(0.95);
  expect(z).toBeLessThan(-116);
});

test('gaat iemand niet opzij, dan kun je er stapvoets langs', () => {
  const { snelstVoorbij, z } = rijd({ x: 0, z: -20 }, stuur(1), 25);
  expect(z).toBeLessThan(-22);
  expect(snelstVoorbij).toBeGreaterThan(0);
  expect(snelstVoorbij).toBeLessThan(1.6);
});

test('wie naast de weg staat, houdt je niet op', () => {
  expect(rijd({ x: 1.2, z: -20 }, stuur(1), 9).z).toBeLessThan(-30);
});
