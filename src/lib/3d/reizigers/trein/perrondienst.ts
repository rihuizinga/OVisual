import type { Toeval } from '@/lib/rekenen/toeval';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { Aanwezige } from '../../trein/bediening/bediening';
import type { Plaats } from '../../wereld/typen';
import type { Loopwereld } from '../gang/lopen';
import type { Stappenkiezer } from '../plannen';
import type { Zicht } from '../plek/zicht';
import type { Reiziger } from '../typen';
import { maakAankomst, neemUitTrein } from './aankomst';
import { maakAanBoord } from './aanBoord';
import type { Bestemmingen } from './bestemming';
import { maakDeurbeurt } from './deurbeurt';
import { leesDeuren, naarBuiten, openDeuren, rondDeur, type Deur } from './deuren';
import { maakInstappen } from './instappen';
import { isBinnen, isOpen, isVertrokken, rijdMee } from './meerijden';
import { maakOproep } from './oproep';
import { maakOvergeven } from './overgeven';

/** Zo ver uit het midden van de trein is iemand echt buiten. */
const BUITEN_M = 1.9;
/** Zo vaak kijken we wie er naar de trein kan. */
const KIJK_SEC = 0.4;

export interface Perronopzet extends Omit<Parameters<typeof maakAankomst>[0], 'toeval'> {
  treinen: () => readonly Haltetrein[];
  mensen: () => readonly Reiziger[];
  wereld: Loopwereld;
  kies: Stappenkiezer;
  zicht: Zicht;
  toeval: Toeval;
  ik: () => Plaats;
  /** Haalt iemand weg die uit beeld is gereden. */
  bijWeg: (r: Reiziger) => void;
  /** Iemand was in gesprek, maar moet nu naar de trein. */
  bijAfscheid: (r: Reiziger) => void;
  /** Iemand rijdt met de speler mee; zie `maakOvergeven`. */
  overgave: Omit<Parameters<typeof maakOvergeven>[0], 'ritten' | 'ik'>;
  bestemmingen: Bestemmingen;
  /** Vertrekt een van deze treinen binnen een paar minuten? */
  komtZo: (treinen: ReturnType<Bestemmingen['treinenVan']>) => boolean;
}

interface Bezoek {
  deuren: readonly Deur[];
  /** Per deur: seconden tot de volgende mag. */
  beurt: Map<string, number>;
  gevuld: boolean;
}

function maakBezoeken() {
  const bezoeken = new WeakMap<Haltetrein, Bezoek>();
  return (halte: Haltetrein): Bezoek => {
    const bezoek = bezoeken.get(halte) ?? { deuren: leesDeuren(halte), beurt: new Map<string, number>(), gevuld: false };
    bezoeken.set(halte, bezoek);
    return bezoek;
  };
}

/** Eerst eruit, dan erin, en na het fluitje niemand meer: alles wat reizigers met een trein aan het perron doen. */
export function maakPerrondienst(opzet: Perronopzet) {
  const { treinen, mensen, wereld, kies, zicht, toeval, ik, bijWeg, bijAfscheid, komtZo, bestemmingen } = opzet;
  const { navigatie } = wereld;
  const bezoekVan = maakBezoeken();
  const ritten = () => mensen().filter(({ rit }) => rit);
  const overgeven = maakOvergeven({ ...opzet.overgave, ritten, ik });
  const instappen = maakInstappen({ wereld, toeval, ik, ritten });
  const komAan = maakAankomst(opzet);
  const { blijfHier, sluitAf, laatLos, verder } = maakAanBoord(wereld, kies);
  const roepOp = maakOproep(mensen, navigatie, instappen, bijAfscheid, bestemmingen.past);
  const regelDeur = maakDeurbeurt(navigatie, instappen.stapIn);
  let nogKijken = 0;

  /** Klaar met de deur: wie buiten staat, is weer een gewone reiziger. */
  function rondAf(r: Reiziger) {
    const rit = r.rit!;
    if (rit.wil === 'eruit' && rit.fase === 'loopt') {
      const plek = rit.halte.trein.naarTrein(r.loper.plek);
      if (naarBuiten(rit.halte, plek) > BUITEN_M) r.rit = null;
    } else if (rit.wil === 'erin' && !rit.halte.instappen && !isBinnen(rit.halte, r.loper.plek) && rit.fase === 'wacht') blijfHier(r);
  }

  function regelTrein(halte: Haltetrein, erin: readonly Reiziger[], sec: number, kijk: boolean) {
    const bezoek = bezoekVan(halte);
    if (halte.fase === 'komt' && !bezoek.gevuld && bezoek.deuren.length > 0) bezoek.gevuld = komAan(halte);
    if (!isOpen(halte)) return erin.forEach(sluitAf);
    neemUitTrein(halte, bezoek.deuren, opzet);
    for (const r of erin) laatLos(r, bezoek.deuren);
    if (kijk) roepOp(halte);
    const open = openDeuren(halte);
    for (const deur of bezoek.deuren) {
      bezoek.beurt.set(deur.id, (bezoek.beurt.get(deur.id) ?? 0) - sec);
      const rij = ritten().filter(({ rit }) => rit!.halte === halte && rit!.deur === deur.id);
      for (const r of rij) {
        const zoekt = r.rit!.wil === 'erin' && !r.rit!.stoel && open.has(deur.id);
        if (zoekt) instappen.zoekPlek(r, rondDeur(halte, deur).binnen);
      }
      if (open.has(deur.id)) regelDeur(halte, deur, rij, bezoek.beurt);
      rij.forEach((r) => void (r.rit && rondAf(r)));
    }
  }

  return {
    /** Elk beeld, nadat de treinen verschoven zijn en voordat iedereen loopt. */
    ververs(sec: number) {
      nogKijken -= sec;
      // Een trein die net geladen is, ligt nog nergens.
      const [kijk, er] = [nogKijken <= 0, treinen().filter(({ fase, langs }) => fase !== 'komt' || langs !== 0)];
      if (kijk) nogKijken = KIJK_SEC;
      for (const halte of er) regelTrein(halte, ritten().filter(({ rit }) => rit!.halte === halte), sec, kijk);
      overgeven.ververs();
      for (const r of ritten()) {
        rijdMee(r, r.rit!);
        if (!er.includes(r.rit!.halte) || isVertrokken(r, r.rit!, zicht)) bijWeg(r);
      }
    },
    vertrek: overgeven.laatsten,
    /** Iemand die met een trein bezig is, weet even niet verder. Geeft waar als dat hier is opgelost. */
    verder,
    /** Gaat er zo een trein naar iemands bestemming? Dan blijft die daarop wachten. */
    wachtOpTrein: (r: Reiziger) => komtZo(bestemmingen.treinenVan(r)),
    /** Wie er in of vlak bij een trein is: een deur gaat niet dicht als er iemand in staat. */
    bijTreinen: (): Aanwezige[] => ritten().map(({ wie, loper: { plek } }) => ({ wie: `reiziger-${wie}`, ...plek })),
  };
}

export type Perrondienst = ReturnType<typeof maakPerrondienst>;
