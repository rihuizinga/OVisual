import * as THREE from 'three';
import { maakBeeldInStapjes } from '@/lib/3d/personage/beelden';
import { BRONS } from '../kleuren';
import { maakStandplaats, type Werkstuk } from '../neerzetten';
import { maakMetselaar } from '../vorm/metselaar';
import { HUGO, OP_SOKKEL } from './hugo';
import * as kerk from './maten';

const DICHTBIJ_M = 6;
const WEG_M = 9;

/** De fijnste Hugo, voor als je voor hem staat. Hij bestaat alleen dan; `staatEr` zegt of de gewone Hugo weg mag. */
export function maakHugoDichtbij(materiaal: THREE.Material): Werkstuk & { staatEr: () => boolean } {
  const { groep, zet, voegToe } = maakStandplaats(kerk);
  const plek = new THREE.Vector3();
  let maker: ReturnType<typeof maakBeeldInStapjes> | null = null;
  let beeld: THREE.Mesh | null = null;

  function ruimOp() {
    beeld?.removeFromParent();
    beeld?.geometry.dispose();
    beeld = maker = null;
  }
  return {
    groep, zet,
    staatEr: () => beeld !== null,
    ververs(camera, tot) {
      const { x, z } = plek.set(HUGO.x, 0, HUGO.z).applyEuler(groep.rotation).add(groep.position);
      const afstand = Math.hypot(x - camera.x, z - camera.z);
      if (afstand > WEG_M) ruimOp();
      if (beeld || (!maker && afstand > DICHTBIJ_M)) return false;
      maker ??= maakBeeldInStapjes('hugo', 'dichtbij');
      while (performance.now() < tot) {
        const { done, value } = maker.next();
        if (!done) continue;
        const m = maakMetselaar();
        m.in(OP_SOKKEL, () => m.neem(value, () => BRONS));
        beeld = voegToe(new THREE.Mesh(m.klaar(), materiaal));
        // De eenvoudige kerk geeft zijn schaduw al.
        beeld.castShadow = false;
        maker = null;
        break;
      }
      return true;
    },
    opruimen() {
      ruimOp();
      groep.removeFromParent();
    },
  };
}
