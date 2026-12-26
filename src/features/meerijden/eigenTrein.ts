import type * as THREE from 'three';
import { zetGloed } from '@/lib/3d/omgeving/lampen';
import type { PadPlek } from '@/lib/3d/spoor/spoorpad';
import { laadTrein } from '@/lib/3d/trein/bouwTrein';
import { maakRijdendeTrein, type RijdendeTrein } from '@/lib/3d/trein/rijdendeTrein';
import type { TreinOpPerron } from '@/services/ov/types';

/** Lengte zolang de echte trein niet bekend is. */
const LENGTE_M = 100;

/** De trein van de reiziger; onzichtbaar tot NS vertelt hoe hij eruitziet. */
export function maakEigenTrein(scene: THREE.Scene) {
  let rijdend: RijdendeTrein | null = null;
  let lampen = 0;
  let gestopt = false;
  const lengte = () => rijdend?.lengte ?? LENGTE_M;

  return {
    lengte,
    async laad(trein: TreinOpPerron) {
      const geladen = await laadTrein(trein);
      if (!geladen || gestopt) return false;
      rijdend = maakRijdendeTrein(geladen);
      zetGloed(rijdend.groep, lampen);
      scene.add(rijdend.groep);
      return true;
    },
    /** `midden` is de plek van het midden van de trein langs de baan. */
    zetOp: (plekOp: (langs: number) => PadPlek, midden: number) => rijdend?.zetOp(plekOp, midden + lengte() / 2),
    zetLampen(sterkte: number) {
      lampen = sterkte;
    },
    stop() {
      gestopt = true;
    },
  };
}
