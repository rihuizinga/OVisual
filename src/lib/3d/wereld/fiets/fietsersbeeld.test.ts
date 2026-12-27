import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { FIETSSOORTEN, maakFietser, maakToeval, type Fietstype } from '../../fiets';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import { maakFietsersbeeld } from './fietsersbeeld';

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

const mens = () => willekeurigUiterlijk(maakToeval(2), {});
const maak = (...soorten: Fietstype[]) => maakFietsersbeeld(soorten.map((soort) => ({ soort, uiterlijk: mens() })));
const vormen = ({ groep }: ReturnType<typeof maak>) =>
  groep.children.filter((deel): deel is THREE.InstancedMesh => deel instanceof THREE.InstancedMesh && deel.visible);

test('een extra soort fiets kost maar een paar tekenopdrachten', () => {
  const [een, veel] = [maak('stadsfiets', 'stadsfiets'), maak('stadsfiets', 'moederfiets', 'bakfiets', 'sportfiets')];
  expect(vormen(veel).length - vormen(een).length).toBeLessThanOrEqual(8);
  een.opruimen();
  veel.opruimen();
});

test('elke fietser staat met zijn hele fiets op zijn eigen plek', () => {
  const soorten: Fietstype[] = ['stadsfiets', 'bakfiets', 'stadsfiets'];
  const beeld = maak(...soorten);
  soorten.forEach((soort, i) => beeld.zet(i, maakFietser({ x: i * 20, y: 0, z: 0, hoek: 0 }, FIETSSOORTEN[soort].basis).stand(), 0));
  beeld.klaar({ x: 0, y: 1.6, z: 0 }, 2);
  const delen = [0, 0, 0];
  const plek = new THREE.Matrix4();
  for (const vorm of vormen(beeld)) {
    for (let n = 0; n < vorm.count; n++) {
      vorm.getMatrixAt(n, plek);
      const wie = Math.round(plek.elements[12]! / 20);
      expect(Math.abs(plek.elements[12]! - wie * 20)).toBeLessThan(1);
      delen[wie]!++;
    }
  }
  // Frame, voorkant, twee wielen, cranks en twee pedalen; de derde rijdt nog niet.
  expect(delen).toEqual([7, 7, 0]);
  beeld.opruimen();
});
