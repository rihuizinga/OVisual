import type { Passagier } from '../../trein/reizigers/passagier';
import type { Reiziger } from '../typen';
import { alsReiziger } from './treinmensen';

interface Opzet {
  zeg: (r: Reiziger, tekst: string, voorJou: boolean) => number;
  spreekAan: (r: Reiziger, zit: boolean, alleen: readonly string[]) => void;
  /** Met wie je praat, ook als de verhalen nog laden. */
  met: () => Reiziger | null;
  breekAf: (zin: string) => void;
}

/** Hoe de conducteur tegen jou en anderen praat, zonder dat jij begint. */
export function maakDienstpraat({ zeg, spreekAan, met, breekAf }: Opzet) {
  let kijkt: Reiziger | null = null;
  return {
    /** Iemand op het station die jou aanspreekt; null als dat voorbij is. */
    kijkNaar: (wie: Reiziger | null) => void (kijkt = wie),
    /** Naar wie jij en het beeld kijken terwijl er nog geen gesprek is. */
    kijkt: () => kijkt,
    wereld: {
      /** Zegt iets boven iemands hoofd; geeft hoeveel seconden dat duurt. */
      zeg: (wie: Passagier, tekst: string, voorJou: boolean) => zeg(alsReiziger(wie), tekst, voorJou),
      /** Begint een gesprek met jou, over een van deze verhalen. */
      begin: (wie: Passagier, zit: boolean, alleen: readonly string[]) => spreekAan(alsReiziger(wie), zit, alleen),
      kijkNaar: (wie: Passagier | null) => void (kijkt = wie && alsReiziger(wie)),
      met: (wie: Passagier) => met() === alsReiziger(wie),
      metAnder: (wie: Passagier) => met() !== null && met() !== alsReiziger(wie),
      breekAf,
    },
  };
}

export type Dienstpraat = ReturnType<typeof maakDienstpraat>['wereld'];
