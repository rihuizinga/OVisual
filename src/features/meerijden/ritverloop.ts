import { isBruikbaar, ritinfo, volgendeStand, type Meting, type Ritinfo, type RitStop } from './ritmodel';

/** Na een langere pauze springt de trein naar de juiste plek in plaats van in te halen. */
const MAX_STAP_S = 3;

export interface Ritmelding extends Ritinfo {
  /** Rijdt de trein op zijn gemeten positie, of volgens de dienstregeling? */
  live: boolean;
}

/** Houdt bij waar de trein is, van beeld tot beeld. */
export function maakRitverloop(stops: RitStop[], begin: number) {
  let meting: Meting | null = null;
  let vorig = begin;
  let stand = volgendeStand(null, stops, meting, begin, 0);
  return {
    langs: () => stand.langs,
    stap(nu: number) {
      const dt = (nu - vorig) / 1000;
      vorig = nu;
      stand = volgendeStand(dt > MAX_STAP_S ? null : stand, stops, meting, nu, dt);
    },
    zetMeting(nieuw: Meting) {
      // Zit de trein er nog nooit op, dan begint hij meteen op de gemeten plek.
      if (meting === null) stand = volgendeStand(null, stops, nieuw, nieuw.moment, 0);
      meting = nieuw;
    },
    melding: (nu: number): Ritmelding => ({ ...ritinfo(stand, stops), live: isBruikbaar(meting, nu) }),
  };
}
