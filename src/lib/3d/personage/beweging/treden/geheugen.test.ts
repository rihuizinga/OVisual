/// <reference types="node" />
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { maakBeweger, type Personagehouding } from '../beweger';

const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
const uit = new Float32Array(600);

/** Laat iemand een stuk trap op lopen en stilstaan, en geeft een zwakke verwijzing naar het station waar die trap in zat. */
function opDeTrap(beweger: ReturnType<typeof maakBeweger>, loopt: boolean) {
  const station = { treden: new Float32Array(1000) };
  const trap = { hoogte: (_x: number, z: number) => station.treden[0]! + Math.floor(-z / 0.29) * 0.172, optrede: 0.172, aantrede: 0.29 };
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid: 1, trap };
  for (let i = 0; i < 90; i++) {
    h.z -= 1 / 60;
    h.y = (-h.z / 0.29) * 0.172;
    beweger.beweeg(h, 1 / 60, drager, uit, 0);
  }
  if (!loopt) for (let i = 0; i < 60; i++) beweger.beweeg({ ...h, gebaar: 'staan', snelheid: 0 }, 1 / 60, drager, uit, 0);
  return new WeakRef(station);
}

test.each([['lopend', true], ['staand', false]])('wie %s op een trap was, houdt het station niet in het geheugen', async (_, loopt) => {
  setFlagsFromString('--expose-gc');
  const ruimOp = runInNewContext('gc') as () => void;
  const beweger = maakBeweger(0.3);
  const station = opDeTrap(beweger, loopt);
  await new Promise((klaar) => setTimeout(klaar, 0));
  ruimOp();
  expect(station.deref()).toBeUndefined();
  // De persoon zelf bestaat nog en kan gewoon verder.
  beweger.beweeg({ x: 9, y: 0, z: 9, hoek: 0, gebaar: 'staan', snelheid: 0 }, 1 / 60, drager, uit, 0);
});
