import * as THREE from 'three';
import { expect } from 'vitest';
import { PANDEN } from '../../../station/delft/winkels';
import type { Delft } from './delfthulp';

/** Zoveel winkelruimtes heeft de hal, elk met een rolluik. */
const RUIMTES = PANDEN.length;

/** Hoe ver het rolluik van deze winkel naar beneden is, van 0 tot 1. */
export function leesLuik(delft: Delft, id: string): number {
  const { pand: { plek, hoog: open } } = delft.station.winkels.find((een) => een.id === id)!;
  let dichtst = { ver: Infinity, hoog: 0 };
  delft.station.groep.updateMatrixWorld(true);
  delft.station.groep.traverse((deel) => {
    if (!(deel instanceof THREE.InstancedMesh) || deel.count !== RUIMTES) return;
    for (let i = 0; i < deel.count; i++) {
      const [op, stand] = [new THREE.Matrix4(), new THREE.Vector3()];
      deel.getMatrixAt(i, op);
      const hoog = new THREE.Vector3().setFromMatrixScale(op).y / (open - 0.02);
      stand.setFromMatrixPosition(op.premultiply(deel.matrixWorld));
      const ver = Math.hypot(stand.x - plek.x, stand.z - plek.z);
      if (ver < dichtst.ver) dichtst = { ver, hoog };
    }
  });
  expect(dichtst.ver).toBeLessThan(0.2);
  return dichtst.hoog;
}
