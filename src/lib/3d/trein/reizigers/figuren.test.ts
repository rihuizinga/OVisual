import * as THREE from 'three';
import { expect, test } from 'vitest';
import { vanafNul } from './figuren';

test('waar iemand naartoe reikt schuift mee met de trein, net als de persoon zelf', () => {
  const nul = new THREE.Vector3(900, 3, -400);
  const plek = (x: number, y: number, z: number) => ({ x: 900 + x, y: 3 + y, z: -400 + z });
  const rust = { hoek: 1, snelheid: 0, gebaar: 'staan' as const };
  const conducteur = vanafNul({ ...rust, ...plek(10, 1, 0), scanner: { bij: plek(11, 2, 1), knik: 0.5 } }, { nul });
  expect(conducteur).toMatchObject({ x: 10, y: 1, z: 0, scanner: { bij: { x: 11, y: 2, z: 1 }, knik: 0.5 } });
  const reiziger = vanafNul({ ...rust, ...plek(11, 1, 1), kaart: { wat: 'pas', bij: plek(11, 2, 1), voor: plek(10, 1, 0) } }, { nul });
  expect(reiziger.kaart).toEqual({ wat: 'pas', bij: { x: 11, y: 2, z: 1 }, voor: { x: 10, y: 1, z: 0 } });
  // Zonder kaartje in de hand blijft het klaarhouden gewoon klaarhouden.
  expect(vanafNul({ ...rust, ...plek(0, 0, 0), scanner: {} }, { nul }).scanner).toEqual({});
});
