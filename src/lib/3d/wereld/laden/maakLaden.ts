import type { Weer } from '@/services/ov/types';
import type { Terugplek } from '../bouw/herstel';
import type { Luisteraars } from '../bouw/luisteraars';
import type { Wereldbouw } from '../spel/bouwWereld';
import { maakKlaarzetter } from './klaarzetter';
import { maakProeven, type Beginplek } from './proeven';

/** Met `terug` sta je weer waar je was; anders start je bij `begin`, een plek op de kaart, of gewoon bij het station. */
export interface Beginstand {
  terug?: Terugplek | null;
  begin?: Beginplek | null;
}

/** Zorgt dat je pas in de wereld komt als alles om je heen er staat. */
export function maakLaden(bouw: Wereldbouw, { terug, begin }: Beginstand, { bijBericht, bijLaden = () => {} }: Luisteraars) {
  let [metWeer, metTijden] = [false, false];
  const binnen = { weer: () => metWeer, vertrekken: () => metTijden };
  const { proeven, tekent } = maakProeven(bouw, binnen, terug ? null : begin ?? null, bijBericht);
  const { af, ververs, toch, isAf } = maakKlaarzetter(proeven, bijLaden);
  return {
    /** Elk beeld. */
    ververs,
    /** Tot de laatste stap is er niets te tekenen: je ziet alleen het laadscherm. */
    achterScherm: () => !tekent() && !isAf(),
    binnen: {
      weer: (weer: Weer | null) => void (metWeer ||= weer !== null),
      vertrekken: () => void (metTijden = true),
    },
    knoppen: {
      /** Alles om je heen staat er. Tot die tijd hoort er iets voor het beeld te staan. */
      klaar: af,
      /** Niet langer wachten, ook al ontbreekt er iets. */
      toch,
    },
  };
}
