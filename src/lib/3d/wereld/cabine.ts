import { liftBij, type Lift } from '../navigatie';
import type { Navigatie, Plaats } from './typen';

const GELIJK_M = 0.03;
/** Zo dicht bij jouw vloer hangt de cabine echt onder je voeten. */
const ONDER_JE_M = 0.4;

/** Voor wie zelf stuurt: je rijdt mee met de lift, en stapt nooit een lege schacht in. */
export function maakCabine() {
  let mee: Lift | null = null;

  return {
    /** Hoogte waarop je staat zolang de liftdeur dicht is; null als je gewoon kunt lopen. */
    hoogte(navigatie: Navigatie, liften: readonly Lift[], plek: Plaats, wilLopen: boolean): number | null {
      if (!mee) {
        const hier = liftBij(navigatie, liften, plek);
        if (!hier || hier.lift.open(hier.niveau)) return null;
        // Wie in een dichte lift wil lopen, wil eruit.
        if (Math.abs(hier.lift.hoogte() - plek.y) > ONDER_JE_M) {
          hier.lift.roep(hier.niveau);
          return plek.y;
        }
        mee = hier.lift;
      }
      const y = mee.hoogte();
      const niveau = mee.niveaus.findIndex((hoog) => Math.abs(hoog - y) < GELIJK_M);
      if (niveau < 0) return y;
      if (mee.open(niveau)) {
        const vloer = mee.niveaus[niveau]!;
        mee = null;
        return vloer;
      }
      if (wilLopen) mee.roep(niveau);
      return y;
    },
    /** Is dit een liftschacht waar de deur dicht hoort te zijn? */
    dicht(navigatie: Navigatie, liften: readonly Lift[], plek: Plaats): boolean {
      const hier = liftBij(navigatie, liften, plek);
      return hier !== null && !hier.lift.open(hier.niveau);
    },
    vergeet: () => void (mee = null),
  };
}
