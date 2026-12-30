import type { Omstander } from '../../navigatie';
import { maakPubliek, type Klapklank } from '../../publiek/publiek';
import type { Toehoorder, Zaal } from '../../publiek/typen';
import type { Plaats } from '../../wereld/typen';
import { groepVan } from '../gang/gezelschap';
import type { Loopwereld } from '../gang/lopen';
import { ver } from '../plek/meten';
import type { Praat } from '../praat/maakPraat';
import type { Reiziger } from '../typen';
import { maakGast, type Pianoplek } from './gast';
import { luisterkring } from './kring';
import { kanKlappen, maakToehoorder } from './toehoorder';

/** Van zo ver komt iemand luisteren, en wie zo dichtbij zit of staat, blijft waar die is. */
const [KOMT_M, BLIJFT_M] = [38, 7];

/** Wie nog zoveel minuten heeft tot zijn trein, komt luisteren. Zijn het er nog maar zoveel, dan loopt die verder. */
const [TIJD_MIN, VERTREKT_MIN] = [6, 4];
/** Wie zijn handen vol heeft, komt alleen luisteren als er dichtbij niemand anders is. */
const HANDEN_VOL = 4;

export interface Muziekopzet {
  piano: Pianoplek;
  klap: Klapklank;
}

interface Opzet {
  mensen: () => readonly Reiziger[];
  wereld: Loopwereld;
  speler: Omstander;
  rustig: boolean;
  minutenTot: (r: Reiziger) => number;
  praat?: Pick<Praat, 'roep' | 'zetMuziek'>;
}

/** Reizigers in de hal die bij de piano blijven staan, klappen, en er soms zelf gaan spelen. */
export function maakPianopubliek(muziek: Muziekopzet | undefined, { mensen, wereld, speler, rustig, minutenTot, praat }: Opzet) {
  if (!muziek) return null;
  const { piano, klap } = muziek;
  const { navigatie, plekken, wegwijzer, toeval } = wereld;
  const vloer = wegwijzer.gebiedVan(piano.sta);
  const zaalmensen = new WeakMap<Toehoorder, Reiziger>();
  const moetWeg = (r: Reiziger) => minutenTot(r) < VERTREKT_MIN;

  /** Heeft iemand tijd? Wie haast heeft, in de rij staat of zo een trein heeft, loopt door. */
  function heeftTijd(r: Reiziger): boolean {
    if (!r.stap || r.stap.rij !== undefined || groepVan(r)[0] !== r || r === gast?.wie()) return false;
    const bezig = groepVan(r).some(({ haast, rit, zwart, aandacht, dienst, passagier, loper: { lift, poort }, zit }) =>
      haast || rit || zwart || aandacht || dienst || passagier || lift || poort || (zit > 0 && zit < 1));
    return !bezig && wegwijzer.gebiedVan(r.loper.plek) === vloer && minutenTot(r) > TIJD_MIN;
  }
  const afstand = (r: Reiziger) => ver(r.loper.plek, piano.plek);
  /** Wie het dichtst bij is, maar niet altijd dezelfde. */
  const kies = (past: (r: Reiziger) => boolean) => mensen()
    .filter((r) => heeftTijd(r) && past(r))
    .map((r) => ({ r, score: afstand(r) * (0.6 + toeval() * 0.8) * (kanKlappen(r) ? 1 : HANDEN_VOL) }))
    .sort((a, b) => a.score - b.score)[0]?.r ?? null;
  const blijft = (r: Reiziger) => afstand(r) < BLIJFT_M && r.fase === 'is er' && (rustig || r.zit === 1);

  const zaal: Zaal = {
    roep(plek: Plaats, rond) {
      const r = kies((een) => blijft(een) || (!rustig && een.zit === 0 && afstand(een) < KOMT_M));
      const sta = !r || blijft(r) ? null : plekken.kiesVrij(r.nr, rond);
      if (!r || (!sta && !blijft(r))) return [];
      const eerste = maakToehoorder(r, plek, sta, { wereld, moetWeg, rustig });
      const mee = groepVan(r).slice(1).map((lid) => maakToehoorder(lid, plek, null, { wereld, moetWeg, rustig, bij: eerste }));
      groepVan(r).forEach((lid, i) => void zaalmensen.set([eerste, ...mee][i]!, lid));
      return [eerste, ...mee];
    },
    zeg: (wie, tekst) => void praat?.roep(zaalmensen.get(wie)!, tekst, piano.bezet() === 'jij'),
  };

  const gastkeuze = ({ uiterlijk: { accessoires: { stok, koffer, rolstoel, inHand } }, zit, gezelschap }: Reiziger) =>
    zit === 0 && !gezelschap && !stok && !koffer && !rolstoel && inHand !== 'koffie';
  const gast = rustig ? null : maakGast({
    piano, wereld, ik: () => speler.plek, kies: () => kies((r) => gastkeuze(r) && afstand(r) < KOMT_M),
  });
  const publiek = maakPubliek({
    optreden: piano.optreden, zaal, plekken: luisterkring(piano.plek, piano.sta, navigatie), klank: klap, toeval, bijApplaus: piano.applaus,
  });
  return {
    ververs(sec: number) {
      praat?.zetMuziek(piano.bezet() === 'jij');
      gast?.ververs(sec);
      publiek.ververs(sec);
    },
    aantal: publiek.aantal,
    /** Je rijdt weg: niemand luistert of speelt nog. */
    stop() {
      praat?.zetMuziek(false);
      gast?.stop();
      publiek.stop();
    },
  };
}
