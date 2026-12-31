import { PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { VASTE_PUNTEN } from '@/features/vliegen/kaart/punten';
import { luchtbeeld } from './schoolbeeld';

const midden = { lat: 52.0067, lng: 4.3565 };

test('alle vaste locaties krijgen een label voor de camera, ook bij verschoven oorsprong', () => {
  const camera = new PerspectiveCamera(65, 1, .1, 5000);
  const anker = new Vector3(110, 0, -235);
  for (const [index, plek] of VASTE_PUNTEN.entries()) {
    const [x, z] = maakProjectie(midden)([plek.plek.lat, plek.plek.lng]);
    camera.position.set(x + anker.x, 100, z + anker.z + 50);
    camera.lookAt(x + anker.x, 8, z + anker.z);
    camera.updateMatrixWorld();
    const zichtbaar = () => luchtbeeld(midden, anker, camera, VASTE_PUNTEN).find(p => p.index === index);
    expect(zichtbaar()?.x).toBeCloseTo(.5);
    camera.rotateY(Math.PI);
    camera.updateMatrixWorld();
    expect(zichtbaar()).toBeUndefined();
  }
});
