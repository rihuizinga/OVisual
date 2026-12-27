import { maakToeval } from '@/lib/rekenen/toeval';
import { beginRoute } from '../../navigatie';
import type { Personagehouding } from '../../personage/beweging/beweger';
import { maakWegwijzer } from '../../personage/beweging/wijzen/wegwijzer';
import { maakBaliewerk, type Baliebezoek } from '../../personage/beweging/zitten/balie';
import { reisinformatieUiterlijk } from '../../personage/werkkleding';
import type { Reisbalie } from '../../station/typen';
import type { Plaats, Stand } from '../../wereld/typen';
import { stap, ver } from '../plek/meten';
import { maakReiziger } from '../reiziger';
import type { Reiziger } from '../typen';

/** Hier sta je als je iets vraagt aan wie naast de balie staat. */
const VOOR_M = 1.2;
/** Zo dicht bij het loket sta jij in de rij. */
const IN_DE_RIJ_M = 1.3;
/** Kom jij erbij staan, dan rondt de ander zijn vraag af. */
const NOG_EVEN_S = 6;
/** Zo lang kijkt de medewerker iets na op het scherm; daarna kijkt die jou weer aan. */
const NAKIJKEN_S = 2.2;
/** Vast nummer, zodat je hier steeds dezelfde mensen treft en zij jou nog kennen. */
const WIE = 7_301_000;

interface Werk {
  volg: (sec: number, bezoek?: Baliebezoek) => Personagehouding;
}

interface Medewerker {
  r: Reiziger;
  werk: Werk;
}

export interface Medewerkeropzet {
  balie: Reisbalie;
  /** Het eerste vrije nummer in de tekening. */
  vanaf: number;
  /** Voor jouw ogen komt of gaat er niemand. */
  zicht: (plek: Plaats) => boolean;
  /** Weinig beweging: zonder bezoek zit en staat iedereen stil. */
  rustig: boolean;
}

function neemDienst(nr: number, plek: Stand, zit: boolean, loket: Stand, werk: Werk): Medewerker {
  const { x, y, z, hoek } = plek;
  const wie = WIE + nr;
  const r: Reiziger = Object.assign(maakReiziger(nr), {
    wie, dienst: 'reisinfo' as const, balie: { loket, bezet: false }, uiterlijk: reisinformatieUiterlijk(maakToeval(wie)),
    loper: beginRoute({ x, y, z }, [{ x, y, z }], 0, hoek), thuis: { x, y, z }, zit: zit ? 1 : 0, houding: werk.volg(0),
  });
  return { r, werk };
}

const voor = (plek: Stand): Stand => ({ ...stap(plek, VOOR_M), hoek: plek.hoek + Math.PI });

/** Praat jij met deze persoon, dan gaat dat voor; anders krijgt de klant aan het loket antwoord. */
function bezoekVan({ aandacht }: Reiziger, klant: Reiziger | null, scherm: Plaats | null): Baliebezoek {
  if (aandacht) return { bezoek: aandacht.voor, praat: aandacht.gebaar === 'praten', wijst: aandacht.gebaar === 'kijken' ? scherm : null };
  // Om de beurt: praat de klant niet, dan praat de medewerker.
  return klant ? { bezoek: klant.houding, praat: klant.gebaar !== 'praten' } : {};
}

/** De twee mensen van Reisinformatie: een achter het loket en een ernaast. Ze zijn er alleen als de balie open is. */
export function maakMedewerkers({ balie, vanaf, zicht, rustig }: Medewerkeropzet) {
  const { zit, sta, loket, blad, toetsen, scherm } = balie;
  const achter = neemDienst(vanaf, zit, true, loket, maakBaliewerk({ ...zit, blad, toetsen: ver(zit, toetsen) }, WIE));
  const ernaast = neemDienst(vanaf + 1, sta, false, voor(sta), maakWegwijzer(sta));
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
      for (const { r, werk } of alle) {
        if (r.aanwezig !== balie.open() && !r.aandacht && !zicht(r.loper.plek)) r.aanwezig = balie.open();
        // Alleen wie erachter zit, heeft een klant aan het loket en een scherm om op te kijken.
        const zitter = r === achter.r;
        if (zitter) nagekeken = r.aandacht?.gebaar === 'kijken' ? nagekeken + sec : 0;
        const bezoek = bezoekVan(r, zitter ? klant : null, zitter && nagekeken < NAKIJKEN_S ? scherm : null);
        const stil = rustig && !bezoek.bezoek && !r.houding.balie?.op;
        const { gezicht } = r.aandacht ?? {};
        r.houding = werk.volg(stil ? 0 : sec, bezoek);
        if (gezicht) r.houding.gezicht = gezicht;
      }
      achter.r.balie!.bezet = klant !== null;
      if (klant && this.isInDeRij(ik)) klant.nog = Math.min(klant.nog, NOG_EVEN_S);
    },
  };
}

export type Medewerkers = ReturnType<typeof maakMedewerkers>;
