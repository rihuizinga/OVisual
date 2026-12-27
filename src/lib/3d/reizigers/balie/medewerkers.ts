import { maakToeval } from '@/lib/rekenen/toeval';
import { maakWegwijzer } from '../../personage/beweging/wijzen/wegwijzer';
import { maakBaliewerk } from '../../personage/beweging/zitten/balie';
import { reisinformatieUiterlijk } from '../../personage/werkkleding';
import type { Reisbalie } from '../../station/typen';
import type { Plaats, Stand } from '../../wereld/typen';
import { stap, ver } from '../plek/meten';
import type { Reiziger } from '../typen';
import { bezoekVan, neemDienst, werkVerder } from './dienst';

/** Hier sta je als je iets vraagt aan wie naast de balie staat. */
const VOOR_M = 1.2;
/** Zo dicht bij het loket sta jij in de rij. */
const IN_DE_RIJ_M = 1.3;
/** Kom jij erbij staan, dan rondt de ander zijn vraag af. */
const NOG_EVEN_S = 6;
/** Zo lang kijkt de medewerker iets na op het scherm; daarna kijkt die jou weer aan. */
const NAKIJKEN_S = 2.2;
const WIE = 7_301_000;

export interface Medewerkeropzet {
  balie: Reisbalie;
  /** Het eerste vrije nummer in de tekening. */
  vanaf: number;
  /** Voor jouw ogen komt of gaat er niemand. */
  zicht: (plek: Plaats) => boolean;
  /** Weinig beweging: zonder bezoek zit en staat iedereen stil. */
  rustig: boolean;
}

const voor = (plek: Stand): Stand => ({ ...stap(plek, VOOR_M), hoek: plek.hoek + Math.PI });

/** De twee mensen van Reisinformatie: een achter het loket en een ernaast. Ze zijn er alleen als de balie open is. */
export function maakMedewerkers({ balie, vanaf, zicht, rustig }: Medewerkeropzet) {
  const { zit, sta, loket, blad, toetsen, scherm } = balie;
  const neem = (nr: number, waar: Pick<Parameters<typeof neemDienst>[0], 'plek' | 'zit' | 'loket' | 'werk'>) => neemDienst({
    nr, wie: WIE + nr, dienst: 'reisinfo', soort: 'reisinfobalie', uiterlijk: reisinformatieUiterlijk(maakToeval(WIE + nr)), ...waar,
  });
  const achter = neem(vanaf, { plek: zit, zit: true, loket, werk: maakBaliewerk({ ...zit, blad, toetsen: ver(zit, toetsen) }, WIE) });
  const ernaast = neem(vanaf + 1, { plek: sta, zit: false, loket: voor(sta), werk: maakWegwijzer(sta) });
  const alle = [achter, ernaast];
  let nagekeken = 0;
  for (const { r } of alle) r.aanwezig = balie.open();

  return {
    alle: alle.map(({ r }) => r),
    aanwezig: () => alle.map(({ r }) => r).filter((r) => r.aanwezig),
    /** Kan een reiziger hier nu iets gaan vragen? */
    open: () => balie.open() && achter.r.aanwezig,
    /** Sta jij aan het loket, of vlak erachter in de rij? */
    isInDeRij: (ik: Plaats) => ver(ik, loket) < IN_DE_RIJ_M && Math.abs(ik.y - loket.y) < 1,
    /** `klant` is de reiziger die nu aan het loket staat. */
    ververs(sec: number, ik: Plaats, klant: Reiziger | null) {
      for (const mens of alle) {
        const { r } = mens;
        if (r.aanwezig !== balie.open() && !r.aandacht && !zicht(r.loper.plek)) r.aanwezig = balie.open();
        // Alleen wie erachter zit, heeft een klant aan het loket en een scherm om op te kijken.
        const zitter = r === achter.r;
        if (zitter) nagekeken = r.aandacht?.gebaar === 'kijken' ? nagekeken + sec : 0;
        const bezoek = bezoekVan(r, zitter ? klant : null, zitter && nagekeken < NAKIJKEN_S ? scherm : null);
        werkVerder(mens, sec, bezoek, rustig);
      }
      achter.r.balie!.bezet = klant !== null;
      if (klant && this.isInDeRij(ik)) klant.nog = Math.min(klant.nog, NOG_EVEN_S);
    },
  };
}

export type Medewerkers = ReturnType<typeof maakMedewerkers>;
