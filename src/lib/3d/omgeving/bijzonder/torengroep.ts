import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { bouwTorens } from './bouwTorens';
import type { Toren } from './typen';

const TORENNAAM = 'torens';

/** Torens tussen de tegels van het Kadaster; ze staan op straathoogte en schuiven mee met het middelpunt. */
export function maakTorengroep(tegelgroep: THREE.Group, torens: readonly Toren[], materiaal: THREE.Material) {
  let vorm: THREE.Mesh | null = null;
  let zichtbaar = false;
  function opruimen() {
    vorm?.removeFromParent();
    vorm?.geometry.dispose();
    vorm = null;
  }
  return {
    opruimen,
    verplaats(midden: Coordinaat) {
      opruimen();
      vorm = bouwTorens(torens, midden, materiaal);
      if (!vorm) return;
      vorm.name = TORENNAAM;
      vorm.visible = zichtbaar;
      vorm.matrixAutoUpdate = false;
      tegelgroep.add(vorm);
    },
    /** Pas als de huizen eromheen er staan; anders zie je een molen alleen op een lege vlakte. */
    toon() {
      zichtbaar = true;
      if (vorm) vorm.visible = true;
    },
    /** De tegelgroep rekent in wereldcoördinaten; draai dat hier terug naar meters rond het station. */
    plaats(wereldNaarStation: THREE.Matrix4, maaiveld: number) {
      vorm?.matrix.copy(wereldNaarStation).invert().multiply(new THREE.Matrix4().makeTranslation(0, maaiveld, 0));
      vorm?.updateMatrixWorld(true);
    },
  };
}
