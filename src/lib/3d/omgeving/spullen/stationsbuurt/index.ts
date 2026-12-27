import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Verte } from '../../../materiaal';
import type { Punt } from '../../../spoor/spoorpad';
import { maakPlantmateriaal } from '../../bijzonder/stationsplein/materiaal';
import { bouwPlanten, strooi, type Beplanting } from '../../bijzonder/stationsplein/planten';
import type { Gronddeel } from '../../straat/typen';
import { maakStraathoogte } from '../../straat/hoogte/straathoogte';
import { kiesBuurt } from './plekken';

interface Opzet {
  delen: readonly Gronddeel[];
  midden: Coordinaat;
  cirkel: Verte['cirkel'];
  maand?: number;
}

/** Laag en dicht groen onder de jonge bomen. */
const PERK: Beplanting = { perM2: 9, hoger: 0.8, breder: 0.9, winter: ['#59603a', '#48532f', '#66683f', '#5a4a34', '#6e5a3c'] };

/** Wat we rond station Delft zelf neerzetten: de vaste spullen en het groen in de perkjes op het plein voor de gemeente. */
export function maakBuurt({ delen, midden, cirkel, maand = new Date().getMonth() }: Opzet) {
  const buurt = kiesBuurt(midden);
  const perken = delen.filter(({ soort, ringen: [ring] }) => soort === 'beplanting' && ring?.every(buurt.opPlein))
    .map(({ ringen }): Punt[][] => ringen);
  const planten = bouwPlanten(strooi(perken, [], maand, PERK), maakPlantmateriaal(cirkel), 0);
  const [hoogte, stand] = [maakStraathoogte(midden), new THREE.Matrix4()];
  for (let i = 0; i < planten.count; i++) {
    planten.getMatrixAt(i, stand);
    stand.elements[13] += hoogte(stand.elements[12], stand.elements[14]);
    planten.setMatrixAt(i, stand);
  }
  return {
    ...buurt,
    groep: new THREE.Group().add(planten),
    opruimen() {
      planten.dispose();
      planten.geometry.dispose();
      (planten.material as THREE.Material).dispose();
    },
  };
}
