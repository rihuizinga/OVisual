import type * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import type { Gevelstand } from '../pand/materiaal';
import { maakMarktmateriaal } from './markt/materiaal';
import type { Werkstuk } from './markt/neerzetten';
import { maakBouwwerk } from './markt/vorm/bouwwerk';

const ZICHTBAAR_KM = 3;
/** Zoveel tijd per beeld mag het bouwen kosten. */
const TIJD_MS = 3;

/** Een nagebouwd station; het bestaat alleen als je in de buurt bent. */
export function maakStationsgebouw(ontwerp: Parameters<typeof maakBouwwerk>[0], stand: Gevelstand) {
  let geheel: { werk: Werkstuk; steen: ReturnType<typeof maakMarktmateriaal> } | null = null;
  function opruimen() {
    geheel?.werk.opruimen();
    geheel?.steen.opruimen();
    geheel = null;
  }
  return {
    opruimen,
    verplaats(midden: Coordinaat): THREE.Object3D | null {
      if (afstandKm(ontwerp.PLEK, midden) > ZICHTBAAR_KM) {
        opruimen();
        return null;
      }
      if (!geheel) {
        const steen = maakMarktmateriaal(stand);
        geheel = { steen, werk: maakBouwwerk(ontwerp, steen.vloeiend()) };
      }
      geheel.werk.zet(midden);
      return geheel.werk.groep;
    },
    /** Voor elk beeld: zet de klok gelijk en bouwt een stukje verder. Geeft terug of er nog een beeld nodig is. */
    ververs(camera: { x: number; z: number }, nu = Date.now()): boolean {
      geheel?.steen.zetTijd(nu);
      return geheel?.werk.ververs(camera, performance.now() + TIJD_MS, nu) ?? false;
    },
  };
}
