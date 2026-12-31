import { lichtProfiel } from '../../licht/zuinig';
import type { Weer } from '@/services/ov/types';
import type { Beginkeuze, Terugplek } from '../bouw/herstel';
import type { Luisteraars } from '../bouw/luisteraars';
import type { Wereldbouw } from '../spel/bouwWereld';
import { startstand, zoekStartplek } from '../waar/startplekken';
import { maakKlaarzetter } from './klaarzetter';
import { vrijeLijn } from './vrijelijn';
import { DIEP_M, maakProeven } from './proeven';

export const UITGECHECKT = 'Je bent uitgecheckt.';

/** Met `terug` sta je weer waar je was; anders start je bij `begin`, de plek die je op de kaart koos, of gewoon bij het station. */
export interface Beginstand {
  terug?: Terugplek | null;
  begin?: Beginkeuze | null;
}

/** Zorgt dat je pas in de wereld komt als alles om je heen er staat. */
export function maakLaden(bouw: Wereldbouw, { terug, begin }: Beginstand, { bijBericht, bijLaden = () => {} }: Luisteraars) {
  let [metWeer, metTijden] = [false, false];
  const binnen = { weer: () => metWeer, vertrekken: () => metTijden };
  const licht = lichtProfiel();
  const keuze = terug ? null : begin;
  const plek = zoekStartplek(keuze?.id);
  const uit = keuze?.uitgecheckt ? [UITGECHECKT] : [];
  if (uit.length > 0) bijBericht(UITGECHECKT);
  /** Kom je terug, of begin je onder een dak of de grond, dan sta je er meteen. */
  function stijgOp(): boolean {
    if (licht) return false;
    const { landing, speler, station, aarde } = bouw;
    const ik = speler.stand();
    if (!terug && ik.y > DIEP_M && !station.binnen(ik)) landing.hang((lijn) => vrijeLijn(lijn, [aarde.gebouwen(), station.wereld.groep]));
    return landing.bezig();
  }
  const { proeven, tekent } = maakProeven(
    bouw, { ...binnen, stijgOp }, plek && startstand(plek, bouw.station.midden),
    (tekst) => bijBericht([...uit, tekst].join(' ')), licht,
  );
  const { af, ververs, toch, isAf } = maakKlaarzetter(proeven, bijLaden);
  return {
    /** Elk beeld. */
    ververs() {
      ververs();
      if (!isAf()) return;
      // Duurde het klaarzetten te lang, dan hing je er nog niet.
      stijgOp();
      bouw.landing.daal();
    },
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
