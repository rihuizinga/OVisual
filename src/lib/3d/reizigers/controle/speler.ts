import type { Toeval } from '@/lib/rekenen/toeval';
import type { Bedienbaar } from '../../wereld/typen';
import type { Passagier } from '../../trein/reizigers/passagier';
import type { Dienstpraat } from '../praat/dienst';
import { GOED, IN_ORDE, NA_FOUT, NA_GOED, NIET_GOED, vraag } from './zinnen';

/** Zo lang blijft de conducteur na een goede pas nog even staan, voor wie wil praten. */
const BLIJFT_S = 5;
/** Hier zweeft de knop: voor zijn borst, onder zijn gezicht. Vanaf je stoel kijk je omhoog, en hangt die lager. */
const HOOG_M = { zit: 0.95, staat: 1.25 };

interface Opzet {
  praat: Dienstpraat;
  bijBericht: (tekst: string) => void;
  toeval: Toeval;
  nu: () => number;
  zit: () => boolean;
}

/** Jouw beurt: de vraag, de knop om je pas te laten zien, en wat er na de piep gebeurt. */
export function maakSpelerbeurt({ praat, bijBericht, toeval, nu, zit }: Opzet) {
  let conducteur: Passagier | null = null;
  let [toont, gepiept, nog] = [false, false, 0];
  const praatMee = () => conducteur !== null && praat.met(conducteur);

  function ding(wie: Passagier): Bedienbaar {
    const naGoed = { id: 'praat', naam: 'Praat', gebaar: 'praten' as const, doe: () => praat.begin(wie, zit(), NA_GOED) };
    return {
      id: 'kaartcontrole', naam: 'Conducteur', bereik: 2.4, zittend: true, eerst: () => true,
      plek: () => ({ ...wie.houding, y: wie.houding.y + HOOG_M[zit() ? 'zit' : 'staat'] }),
      handelingen: () => (gepiept ? [naGoed] : [{ id: 'toon-pas', naam: 'Laat je pas zien', doe: () => void (toont = true) }]),
    };
  }

  return {
    toont: () => toont,
    begin(wie: Passagier) {
      [conducteur, toont, gepiept, nog] = [wie, false, false, 0];
      praat.kijkNaar(wie);
      praat.zeg(wie, vraag(nu()), true);
    },
    piep(goed: boolean) {
      [gepiept, nog] = [true, BLIJFT_S];
      bijBericht(goed ? GOED : NIET_GOED);
      if (goed) praat.zeg(conducteur!, IN_ORDE[Math.floor(toeval() * IN_ORDE.length)]!, true);
      else praat.begin(conducteur!, zit(), NA_FOUT);
    },
    ververs(sec: number) {
      if (gepiept && !praatMee()) nog -= sec;
    },
    blijft: () => praatMee() || nog > 0,
    klaar() {
      if (!conducteur) return;
      praat.kijkNaar(null);
      conducteur = null;
    },
    /** De knop bij de conducteur; null als het nu niet om jou gaat, leeg als je je pas al laat zien of praat. */
    dingen: (): Bedienbaar[] | null => (conducteur && !praatMee() ? (toont && !gepiept ? [] : [ding(conducteur)]) : null),
    gaatOverJou: () => conducteur !== null,
  };
}
