import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Gevelstand } from '../pand/materiaal';
import { bouwTorens } from './bouwTorens';
import { maakHuisVanDelft } from './huisvandelft';
import type { Toren } from './typen';

const TORENNAAM = 'torens';

/** Torens en nagebouwde gebouwen tussen de tegels van het Kadaster; ze staan op straathoogte en schuiven mee met het middelpunt. */
export function maakTorengroep(tegelgroep: THREE.Group, torens: readonly Toren[], materiaal: THREE.Material, stand: Gevelstand) {
  const groep = new THREE.Group();
  const huisVanDelft = maakHuisVanDelft(stand);
  let vorm: THREE.Mesh | null = null;
  groep.name = TORENNAAM;
  groep.visible = groep.matrixAutoUpdate = false;
  tegelgroep.add(groep);
  function ruimTorensOp() {
    vorm?.removeFromParent();
    vorm?.geometry.dispose();
    vorm = null;
  }
  return {
    opruimen() {
      ruimTorensOp();
      huisVanDelft.opruimen();
      groep.removeFromParent();
    },
    verplaats(midden: Coordinaat) {
      ruimTorensOp();
      vorm = bouwTorens(torens, midden, materiaal);
      const huis = huisVanDelft.verplaats(midden);
      for (const deel of [vorm, huis]) if (deel) groep.add(deel);
      groep.traverse((deel) => (deel.name = TORENNAAM));
    },
    /** Pas als de huizen eromheen er staan; anders zie je een molen alleen op een lege vlakte. */
    toon() {
      groep.visible = true;
    },
    /** De tegelgroep rekent in wereldcoördinaten; draai dat hier terug naar meters rond het station. */
    plaats(wereldNaarStation: THREE.Matrix4, maaiveld: number) {
      groep.matrix.copy(wereldNaarStation).invert().multiply(new THREE.Matrix4().makeTranslation(0, maaiveld, 0));
      groep.updateMatrixWorld(true);
    },
  };
}
