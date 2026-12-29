import { klem } from '@/lib/rekenen/getal';
import type { Stuur } from '../bediening';

/** Zo vlug draait de camera hooguit achter je aan, en zo rustig komt dat op gang: een klein stapje opzij draait het beeld nauwelijks. */
const [DRAAI_MAX, OP_GANG] = [3.6, 11];
/** Zo sterk trekt de camera naar achter je; hoe dichterbij, hoe zachter. */
const TREKT = 6;
/** Verder opzij dan dit stap je achteruit: dan blijft de camera staan. En vanaf zo dichtbij draait hij weer mee. */
export const [ACHTERUIT, WEER_VOORUIT] = [1.9, 1.7];
/** Zoveel mag je duim trillen of terugzakken zonder dat je opnieuw afslaat. */
const SPELING = 0.35;

export interface Gevolgd {
  /** Zoveel draait de camera dit beeld, in radialen. */
  draai: number;
  /** Waar je dan nog heen loopt, gezien vanuit de gedraaide camera. */
  stuur: Stuur;
}

/**
 * Draait de camera achter je aan als je van richting verandert. Je loopt meteen de nieuwe kant op en blijft die lijn houden: wat de
 * camera draait, telt niet nog eens mee. Houd je je duim naar rechts, dan sla je dus één keer rechtsaf en ga je daarna rechtdoor.
 */
export function maakAchterna() {
  /** Hoeveel van de hoek van je duim de camera al heeft gedraaid. */
  let gedaan = 0;
  let vaart = 0;
  let achteruit = false;
  return {
    vergeet: () => void ([gedaan, vaart, achteruit] = [0, 0, false]),
    volg(sec: number, { opzij, vooruit, rennen }: Stuur): Gevolgd {
      const [kracht, duim] = [Math.min(1, Math.hypot(opzij, vooruit)), Math.atan2(opzij, vooruit)];
      achteruit = kracht > 0 && Math.abs(duim) > (achteruit ? WEER_VOORUIT : ACHTERUIT);
      if (kracht === 0 || achteruit) {
        [gedaan, vaart] = [0, 0];
        return { draai: 0, stuur: { opzij, vooruit, rennen } };
      }
      // Gaat je duim terug naar het midden, dan ga je rechtdoor: vooruit is altijd waar je nu kijkt.
      const kant = Math.sign(duim);
      gedaan = kant * klem(gedaan * kant, 0, Math.abs(duim) < SPELING ? Math.abs(duim) : Math.abs(duim) + SPELING);
      const over = Math.max(0, Math.abs(duim) - Math.abs(gedaan));
      vaart = Math.min(DRAAI_MAX, vaart + OP_GANG * sec, over * TREKT);
      const draai = kant * Math.min(over, vaart * sec);
      gedaan += draai;
      const rest = kant * over - draai;
      return { draai, stuur: { opzij: Math.sin(rest) * kracht, vooruit: Math.cos(rest) * kracht, rennen } };
    },
  };
}
