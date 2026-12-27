import * as THREE from 'three';
import { TASMAAT, type Handtas } from './tas/vormen';

/**
 * Een onzichtbaar blokje om iemand met `houd(i, greep, 'hangt')` in de hand te geven. Zo hangt de arm er goed bij en weet je waar de
 * hand is, terwijl alle tassen en lijnen samen in één keer getekend worden.
 */
export function maakGreep(tas?: Handtas) {
  const { breed, hoog, hengsel, diep } = tas ? TASMAAT[tas] : { breed: 0.02, hoog: 0.03, hengsel: 0.02, diep: 0.02 };
  const blok = new THREE.BoxGeometry(breed, hoog + hengsel, diep).translate(0, -(hoog + hengsel) / 2, 0);
  return new THREE.Mesh(blok, new THREE.MeshBasicMaterial({ visible: false }));
}
export type Greepblok = ReturnType<typeof maakGreep>;
