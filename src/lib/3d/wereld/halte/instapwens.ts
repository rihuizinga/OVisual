import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Plaats, Stand } from '../typen';

/** Loop je verder dan dit van de deur weg, dan wil je er niet meer in. */
const BIJ_DEUR_M = 1.5;

/** Je koos een trein: sta je bij de deur, dan stap je in zodra die open is. `loop` brengt je naar binnen. */
export function maakInstapwens(loop: (doel: Stand) => void) {
  let wens: Haltetrein | null = null;
  return {
    /** Je staat bij de deur van deze trein. */
    wil: (trein: Haltetrein) => void (wens = trein),
    ververs(ik: Plaats) {
      if (!wens) return;
      const { fase, instappen, ikBinnen, trein } = wens;
      const deur = fase === 'staat' && instappen && !ikBinnen ? dichtsteDeur(trein, ik, true) : null;
      if (!deur || Math.hypot(deur.buiten.x - ik.x, deur.buiten.z - ik.z) > BIJ_DEUR_M) return void (wens = null);
      const open = dichtsteDeur(trein, ik);
      if (open?.id !== deur.id) return;
      wens = null;
      loop(open.binnen);
    },
  };
}
