import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Fietstype } from '../typen';
import { bouwFiets } from './bouwFiets';

function meet(type: Fietstype, geladen: boolean) {
  const fiets = bouwFiets(type, { fijn: 1, geladen });
  let [delen, driehoeken] = [0, 0];
  fiets.groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    delen++;
    driehoeken += (deel.geometry.index ?? deel.geometry.getAttribute('position')).count / 3;
  });
  fiets.opruimen();
  return { delen, driehoeken };
}

test.each<Fietstype>(['moederfiets', 'bakfiets'])('een kind of boodschappen op de %s kosten bijna niets', (type) => {
  const [leeg, vol] = [meet(type, false), meet(type, true)];
  expect(vol.delen).toBe(leeg.delen);
  expect(vol.driehoeken).toBeGreaterThan(leeg.driehoeken);
  expect(vol.driehoeken - leeg.driehoeken).toBeLessThan(1000);
});

test('een gewone fiets heeft niets te vervoeren', () => {
  expect(meet('stadsfiets', true)).toEqual(meet('stadsfiets', false));
});
