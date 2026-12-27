import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Personagehouding } from '../hand/drager';

/** Eerst kijkt iemand waar de vinger heen gaat, dan even naar het bezoek, en zo om en om. */
const [ERHEEN_S, TERUG_S] = [1.7, 1.3];

const richting = (van: Stand, naar: Plaats) => kortsteDraai(Math.atan2(naar.x - van.x, van.z - naar.z) - van.hoek);

/** Waar iemand kijkt die met bezoek praat en soms iets aanwijst. */
export function maakBlik(plek: Stand) {
  let wijstS = 0;
  const blik = {
    /** Zo ver opzij, in radialen; 0 is recht vooruit. */
    hoek: 0,
    volg(sec: number, bezoek: Plaats | null, wijst: Plaats | null) {
      wijstS = wijst ? wijstS + sec : 0;
      const erheen = wijst && (!bezoek || wijstS % (ERHEEN_S + TERUG_S) < ERHEEN_S);
      const doel = erheen ? wijst : bezoek;
      blik.hoek = doel ? richting(plek, doel) : 0;
    },
  };
  return blik;
}

/** Wat er bij de wegwijzer gebeurt. */
export interface Vraag {
  /** Wie er de weg vraagt; leeg als er niemand is. */
  bezoek?: Plaats | null;
  /** Is de medewerker zelf aan het woord? */
  praat?: boolean;
  /** Hier moet het bezoek heen. */
  wijst?: Plaats | null;
}

/** Verder dan dit draait een hoofd niet. */
const OPZIJ_MAX = 1.2;

/**
 * Iemand die voor een balie staat met de armen over elkaar, en bezoek de weg wijst.
 * Roep `volg` elk beeld aan en geef wat eruit komt aan `zet`.
 */
export function maakWegwijzer(plek: Stand) {
  const blik = maakBlik(plek);
  const houding: Personagehouding = { ...plek, snelheid: 0, gebaar: 'wachten', armen: 'over elkaar', blik: 0 };
  let sinds = 0;
  return {
    volg(sec: number, { bezoek = null, praat = false, wijst = null }: Vraag = {}): Personagehouding {
      sinds = bezoek ? sinds + sec : 0;
      blik.volg(sec, bezoek, wijst);
      houding.blik = Math.max(-OPZIJ_MAX, Math.min(OPZIJ_MAX, blik.hoek));
      houding.wijst = wijst ?? undefined;
      houding.gebaar = !bezoek ? 'wachten' : praat ? 'praten' : 'luisteren';
      houding.gezicht = bezoek && sinds > 0.2 && sinds < 2.5 ? 'blij' : 'neutraal';
      return houding;
    },
  };
}
