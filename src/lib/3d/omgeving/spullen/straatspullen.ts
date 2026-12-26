import * as THREE from 'three';
import { voltooi } from '../../navigatie/werk';
import { bouwInrichting, type Meubel } from '../../station/basis/inrichting';
import { maakLichtstand, metBinnenlicht } from '../../station/basis/binnenlicht';
import { BUITEN } from '../../station/onderdelen/buiten';
import { MEUBELS } from '../../station/onderdelen/meubels';
import { PLANTEN } from '../../station/onderdelen/planten';
import type { Plaats } from '../../wereld/typen';
import { maakBomen } from './bomen';
import type { Ding } from './plaats';

/** Dezelfde modellen als op en rond het station. */
const MODELLEN: Record<Exclude<Ding['soort'], 'boom'>, Meubel> = {
  lantaarn: BUITEN.lantaarn, paaltje: BUITEN.paaltje, fietsenrek: BUITEN.fietsenrek,
  bank: MEUBELS.houtenBank, afvalbak: MEUBELS.afvalbak, bloembak: PLANTEN.plantenbak,
};
/** Overdag is een straatlantaarn uit. */
const LAMP_AAN = 2.4;

/** Alles wat rond een station buiten staat: bomen in drie tekenopdrachten en al het meubilair samen in één. */
export function maakStraatspullen(dingen: readonly Ding[], maand = new Date().getMonth()) {
  const lak = metBinnenlicht(
    new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide }),
    maakLichtstand(), { lak: true },
  );
  const bomen = maakBomen(dingen.filter(({ soort }) => soort === 'boom'), maand);
  const plaatsingen = dingen.flatMap(({ soort, ...plek }) => (soort === 'boom' ? [] : [{ naam: soort, ...plek }]));
  // Geen van deze modellen heeft glas.
  const meubels = voltooi(bouwInrichting(MODELLEN, plaatsingen, lak, lak));
  return {
    groep: new THREE.Group().add(bomen.groep, meubels.groep),
    /** Elk beeld aanroepen; kost niets zolang je op je plek blijft. */
    ververs(ik: Plaats) {
      bomen.ververs(ik);
      meubels.ververs(ik);
    },
    /** 0 is dag, 1 is nacht. */
    zetLampen: (sterkte: number) => void (lak.emissiveIntensity = sterkte * LAMP_AAN),
    opruimen() {
      bomen.opruimen();
      meubels.groep.traverse((deel) => deel instanceof THREE.BatchedMesh && deel.dispose());
      lak.dispose();
    },
  };
}
