import { klem, meng } from '@/lib/rekenen/getal';
import type { Stuur } from '../bediening';

/** Zo vlug draait de camera hooguit achter je aan, en zo rustig komt dat op gang: een klein stapje opzij draait het beeld nauwelijks. */
const OPZIJ = { hooguit: 2.2, opGang: 6 };
/** Keer je om, dan gaat het vlugger: anders ren je te lang naar de camera toe. */
const OM = { hooguit: 8, opGang: 45 };
/** Tot haaks gaat het rustig; hoe verder naar achteren je duwt, hoe vlugger. */
const HAAKS = Math.PI / 2;
/** Duw je recht naar achteren, dan keer je precies om. Schuin naar achteren is een scherpe bocht. */
const NAAR_ACHTEREN = 2.85;
/** Zo sterk trekt de camera naar achter je; hoe dichterbij, hoe zachter. */
const TREKT = 5;
/** Zoveel mag je duim trillen of terugzakken zonder dat je opnieuw afslaat. */
const SPELING = 0.35;
/** Zo vlug blijf je draaien zolang je duim haaks of schuin naar achteren staat, in radialen per seconde: een bocht van ruim twee meter. */
const DOORDRAAI = 1.7;

export interface Gevolgd {
  /** Zoveel draait de camera dit beeld, in radialen. */
  draai: number;
  /** Waar je dan nog heen loopt, gezien vanuit de gedraaide camera. */
  stuur: Stuur;
}

/**
 * Draait de camera achter je aan als je van richting verandert. Je loopt meteen de nieuwe kant op en blijft die lijn houden: wat de
 * camera draait, telt niet nog eens mee. Kijkt de camera weer recht over je schouder en staat je duim nog opzij, dan blijf je draaien,
 * tot je hem terugduwt of loslaat. Naar achteren is één keer omkeren en doorrennen.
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
      // Net omgekeerd en je duim zakt naar de andere kant: links om of rechts om, je bent al om.
      if (gedaan * kant < 0 && Math.abs(gedaan) > NAAR_ACHTEREN) gedaan = -gedaan;
      gedaan = kant * klem(gedaan * kant, 0, Math.abs(duim) < SPELING ? Math.abs(duim) : Math.abs(duim) + SPELING);
      const over = Math.max(0, Math.abs(duim) - Math.abs(gedaan));
      const om = klem((Math.abs(duim) - HAAKS) / (NAAR_ACHTEREN - HAAKS));
      const [hooguit, opGang] = [meng(OPZIJ.hooguit, OM.hooguit, om), meng(OPZIJ.opGang, OM.opGang, om)];
      vaart = Math.min(hooguit, vaart + opGang * sec, over * TREKT);
      const naar = kant * Math.min(over, vaart * sec);
      gedaan += naar;
      const rest = kant * over - naar;
      const door = Math.abs(duim) > NAAR_ACHTEREN ? 0 : DOORDRAAI * kracht * klem((Math.abs(duim) - SPELING) / (HAAKS - SPELING));
      // Trekt de camera nog maar zo zacht, dan neemt de bocht het over: van afslag naar bocht zonder hapering.
      const draai = over * TREKT <= door ? kant * door * sec : naar;
      return { draai, stuur: { opzij: Math.sin(rest) * kracht, vooruit: Math.cos(rest) * kracht, rennen } };
    },
  };
}
