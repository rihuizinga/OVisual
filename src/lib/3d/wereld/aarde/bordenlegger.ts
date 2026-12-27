import type { Coordinaat } from '@/services/ov/types';
import { maakStraatbeeld, type Straatbeeld } from '../../omgeving/straatbeeld';
import type { Plaats } from '../typen';
import type { Grondlaag } from './grondlaag';

type Laag = Pick<Grondlaag, 'midden' | 'groep' | 'bijOpruimen'>;

/** Zet verkeersborden op de grond van een station, ook als je later terugkomt. Ze verdwijnen samen met hun grond. */
export function maakBordenlegger() {
  let borden: { beeld: Straatbeeld; midden: Coordinaat } | null = null;
  const staand = new WeakMap<Laag, ReturnType<typeof maakStraatbeeld>>();

  function leg(grond: Laag) {
    if (borden?.midden !== grond.midden || staand.has(grond)) return;
    const beeld = maakStraatbeeld(borden.beeld, borden.midden);
    grond.groep.add(beeld.groep);
    grond.bijOpruimen(beeld.opruimen);
    staand.set(grond, beeld);
  }

  return {
    /** Mag eerder of later komen dan de grond zelf. */
    zet: (beeld: Straatbeeld, midden: Coordinaat) => void (borden = { beeld, midden }),
    /** Elk beeld, met de grond waar je op staat en de plek van de camera. */
    volg(grond: Laag, camera: Plaats) {
      leg(grond);
      staand.get(grond)?.ververs(camera);
    },
  };
}
