import * as THREE from 'three';
import { bouwFiets, type Fietsbeeld } from '../../fiets';
import { maakFietsmateriaal } from '../../fiets/vorm/materiaal';
import { maakPersonages } from '../../personage/personages';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Houding, Plaats } from '../typen';

const KLEUREN = ['#1f3a34', '#22303f', '#7d1f24', '#26282b', '#b9b3a4', '#3f5a6b', '#6a7f3a', '#8c5a2b'];

/**
 * Tekent alle fietsers samen. Er is maar één fiets, die als mal voor iedereen om de beurt in de goede stand wordt gezet:
 * zo kosten tien fietsers net zoveel tekenopdrachten als één.
 */
export function maakFietsersbeeld(uiterlijken: readonly Uiterlijk[]) {
  const materiaal = maakFietsmateriaal();
  const mal = bouwFiets('stadsfiets', { kleur: '#ffffff', materiaal, fijn: 1 });
  const personages = maakPersonages(uiterlijken, { zuinig: true });
  const groep = new THREE.Group().add(personages.groep);
  const delen: { van: THREE.Mesh; naar: THREE.InstancedMesh }[] = [];
  function giet(van: THREE.Mesh) {
    const naar = new THREE.InstancedMesh(van.geometry, van.material, uiterlijken.length);
    uiterlijken.forEach((_, i) => naar.setColorAt(i, new THREE.Color(KLEUREN[i % KLEUREN.length])));
    naar.castShadow = van.castShadow;
    // De fietsers rijden overal; de grens van één plek klopt dus nooit.
    naar.frustumCulled = false;
    naar.count = 0;
    delen.push({ van, naar });
    groep.add(naar);
    return naar;
  }
  mal.groep.traverse((van) => void (van instanceof THREE.Mesh && van.visible && giet(van)));
  const lichtvlekken = giet(mal.lichtvlek);
  lichtvlekken.visible = false;

  return {
    groep,
    zetLicht(sterkte: number) {
      materiaal.zetLicht(sterkte);
      lichtvlekken.visible = sterkte > 0;
    },
    /** Zet fietser `i` neer en geeft de houding van wie erop zit. */
    zet(i: number, stand: Fietsbeeld, sec: number): Houding {
      mal.zetStand(stand);
      mal.groep.updateMatrixWorld(true);
      for (const { van, naar } of delen) naar.setMatrixAt(i, van.matrixWorld);
      const { x, y, z, hoek, snelheid } = stand;
      const houding: Houding = { x, y, z, hoek, snelheid, gebaar: 'fietsen' };
      personages.zet(i, { ...houding, fiets: { greep: mal.grepen() } }, sec);
      return houding;
    },
    klaar(oog: Plaats, aantal: number) {
      for (const { naar } of delen) {
        naar.count = aantal;
        naar.instanceMatrix.needsUpdate = true;
      }
      personages.klaar(oog);
    },
    opruimen() {
      groep.removeFromParent();
      personages.opruimen();
      for (const { naar } of delen) naar.dispose();
      mal.opruimen();
    },
  };
}
