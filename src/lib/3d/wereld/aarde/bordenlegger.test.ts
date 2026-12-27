import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Straatbeeld } from '../../omgeving/straatbeeld';
import { maakBordenlegger } from './bordenlegger';

const camera = { x: 0, y: 2, z: 0 };
const beeld: Straatbeeld = { bron: '', opgehaald: '', palen: [[52, 4.3, 'paal', [['C2', 90]]]] };

test('borden staan alleen op de grond van hun eigen station, ook als je terugkomt, en gaan met die grond weg', () => {
  const [delft, schiedam] = [{ lat: 52, lng: 4.3 }, { lat: 51.9, lng: 4.4 }];
  const opruimers: (() => void)[] = [];
  const bijOpruimen = (ruim: () => void) => void opruimers.push(ruim);
  const grond = (midden: typeof delft) => ({ midden, groep: new THREE.Group(), bijOpruimen });
  const borden = maakBordenlegger();
  const [hier, daar, terug] = [grond(delft), grond(schiedam), grond(delft)];
  borden.zet(beeld, delft);
  for (const plek of [hier, daar, terug]) for (let i = 0; i < 50; i++) borden.volg(plek, camera);
  expect([hier, daar, terug].map(({ groep }) => groep.children.length)).toEqual([1, 0, 1]);
  expect(opruimers).toHaveLength(2);
  opruimers[0]!();
  expect(hier.groep.children[0]!.children).toHaveLength(0);
});
