import type { Reisbalie } from '../../station/typen';
import type { Omstander } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Beeld } from '../beeld';
import type { Plekken } from '../plek/plekken';
import { ver } from '../plek/meten';
import type { Reiziger } from '../typen';
import { maakMedewerkers } from './medewerkers';

/** Zo dicht bij het loket staat wie geholpen wordt. */
const AAN_LOKET_M = 0.6;

interface Opzet {
  informatie: Reisbalie | undefined;
  plekken: Plekken;
  /** Zoveel reizigers zijn er; het personeel krijgt de nummers daarna. */
  aantal: number;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  rustig: boolean;
}

/** Reisinformatie in de hal: het personeel, en wie er in de rij staat. Zonder balie gebeurt er niets. */
export function maakBalie({ informatie, plekken, aantal, zicht, rustig }: Opzet) {
  const werk = informatie && maakMedewerkers({ balie: informatie, vanaf: aantal, zicht: zicht.ziet, rustig });
  const personeel = (): readonly Reiziger[] => werk?.aanwezig() ?? [];
  // Zomaar gaan staan wachten doet niemand voor het loket of tegen een medewerker aan.
  if (werk) for (const [i, { balie, loper }] of werk.alle.entries()) plekken.neem(aantal + i, i === 0 ? balie!.loket : loper.plek);

  /** De reiziger die nu aan het loket staat te praten. */
  function klantVan(reizigers: readonly Reiziger[]): Reiziger | null {
    const nr = plekken.rij.vooraan();
    const klant = nr === null ? undefined : reizigers[nr];
    const isEr = klant?.fase === 'is er' && klant.stap?.rij !== undefined && ver(klant.loper.plek, informatie!.loket) < AAN_LOKET_M;
    return isEr ? klant : null;
  }

  return {
    alle: werk?.alle ?? [],
    personeel,
    omstanders: (): readonly Omstander[] => personeel().map(({ loper }) => loper),
    /** Met weinig beweging loopt niemand, en zou een klant er dus altijd blijven staan. */
    open: () => !rustig && (werk?.open() ?? false),
    ververs(sec: number, ik: Plaats, reizigers: readonly Reiziger[], beeld: Beeld) {
      if (!werk) return;
      const klant = klantVan(reizigers);
      plekken.rij.zetJij(werk.isInDeRij(ik), klant !== null);
      werk.ververs(sec, ik, klant);
      for (const r of werk.alle) beeld.zet(r, sec, zicht.teken(r.houding));
    },
  };
}

export type Balie = ReturnType<typeof maakBalie>;
