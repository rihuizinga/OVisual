import { klem, meng } from '@/lib/rekenen/getal';
import type { Stuur } from '../bediening';

/** Zo vlug draait de camera hooguit achter je aan, en zo rustig komt dat op gang: een klein stapje opzij draait het beeld nauwelijks. */
const OPZIJ = { hooguit: 2.2, opGang: 6 };
/** Keer je om, dan gaat het vlugger: anders ren je te lang naar de camera toe. */
const OM = { hooguit: 8, opGang: 45 };
/** Tot haaks gaat het rustig; hoe verder naar achteren je duwt, hoe vlugger. */
const HAAKS = Math.PI / 2;
/** Duw je ongeveer naar achteren, dan keer je precies om. Schuin naar achteren blijft gewoon schuin. */
const NAAR_ACHTEREN = 2.4;
/** Zo sterk trekt de camera naar achter je; hoe dichterbij, hoe zachter. */
const TREKT = 5;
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
 * Naar achteren is één keer omkeren.
 */
export function maakAchterna() {
  /** Hoeveel van de hoek van je duim de camera al heeft gedraaid. */
  let gedaan = 0;
  let vaart = 0;
  return {
    vergeet: () => void ([gedaan, vaart] = [0, 0]),
    volg(sec: number, { opzij, vooruit, rennen }: Stuur): Gevolgd {
      const kracht = Math.min(1, Math.hypot(opzij, vooruit));
      if (kracht === 0) {
        [gedaan, vaart] = [0, 0];
        return { draai: 0, stuur: { opzij, vooruit, rennen } };
      }
      let duim = Math.atan2(opzij, vooruit);
      // Naar achteren trilt een duim van links naar rechts; dat is niet nog een keer omkeren.
      if (Math.abs(duim) > NAAR_ACHTEREN) duim = Math.PI * Math.sign(gedaan || duim);
      // Gaat je duim terug naar het midden, dan ga je rechtdoor: vooruit is altijd waar je nu kijkt.
      const kant = Math.sign(duim);
      gedaan = kant * klem(gedaan * kant, 0, Math.abs(duim) < SPELING ? Math.abs(duim) : Math.abs(duim) + SPELING);
      const over = Math.max(0, Math.abs(duim) - Math.abs(gedaan));
      const om = klem((Math.abs(duim) - HAAKS) / (NAAR_ACHTEREN - HAAKS));
      const [hooguit, opGang] = [meng(OPZIJ.hooguit, OM.hooguit, om), meng(OPZIJ.opGang, OM.opGang, om)];
      vaart = Math.min(hooguit, vaart + opGang * sec, over * TREKT);
      const draai = kant * Math.min(over, vaart * sec);
      gedaan += draai;
      const rest = kant * over - draai;
      return { draai, stuur: { opzij: Math.sin(rest) * kracht, vooruit: Math.cos(rest) * kracht, rennen } };
    },
  };
}
