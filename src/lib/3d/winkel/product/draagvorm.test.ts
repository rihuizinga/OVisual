import * as THREE from 'three';
import { expect, it } from 'vitest';
import type { Draagsel } from '@/lib/winkel/draagsel';
import { PRODUCTEN } from '@/lib/winkel/producten';
import { maakDraagvorm } from './draagvorm';
import type { Productvel } from './productvel';

const ALLES = PRODUCTEN.map(({ id }) => id);
/** Voor de maten doet het er niet toe wat er op de etiketten staat. */
const VEL = { vel: { effen: [0, 0, 0, 0] }, plek: new Map(ALLES.map((id) => [id, [0, 0, 0, 0]])) } as unknown as Productvel;

function maten(draagsel: Draagsel) {
  const vorm = maakDraagvorm(draagsel, VEL, '#0b7fc1');
  vorm.computeBoundingBox();
  return vorm.boundingBox!;
}

it.each(ALLES)('%s steekt niet door de bodem of de lange kant van een mandje', (id) => {
  const { min, max } = maten({ soort: 'mandje', producten: [id, id, id] });
  expect(min.y).toBeGreaterThanOrEqual(-0.001);
  expect(max.x - min.x).toBeLessThan(0.43);
  expect(max.y, 'steekt boven het hengsel uit').toBeLessThan(0.39);
  expect(maten({ soort: 'tas', producten: [id, id] }).max.y, 'steekt boven de tas uit').toBeLessThan(0.45);
});

it.each(['mandje', 'tas'] as const)('een %s hangt aan zijn hengsel: dat is het hoogste punt', (soort) => {
  const { max, min } = maten({ soort, producten: ['appel'] });
  expect(max.y).toBeCloseTo(soort === 'tas' ? 0.44 : 0.38, 1);
  // Lang in de looprichting, zodat hij langs je been past.
  const maat = new THREE.Box3(min, max).getSize(new THREE.Vector3());
  expect(maat.x).toBeGreaterThan(maat.z);
});

it('twee dingen in één hand zitten achter elkaar en op dezelfde hoogte', () => {
  const [een, twee] = [maten({ soort: 'los', producten: ['colablik'] }), maten({ soort: 'los', producten: ['colablik', 'colablik'] })];
  expect(twee.max.z - twee.min.z).toBeCloseTo(2 * (een.max.z - een.min.z), 2);
  expect(twee.max.y - twee.min.y).toBeCloseTo(een.max.y - een.min.y, 3);
});
