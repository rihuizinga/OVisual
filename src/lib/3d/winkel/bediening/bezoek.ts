import type { Bon } from '@/lib/winkel/kassa';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Plaats } from '../../wereld/typen';
import type { Sluis, Winkelmaat } from '../indeling/typen';

/** Buiten deze strook voor de deur ben je de winkel uit. */
const [DREMPEL_BINNEN, DREMPEL_BUITEN] = [-0.3, 0.55];
/** Zo dicht bij het poortje sta je ervoor, en zo dichtbij komt iemand anders eraan. */
const [JIJ_BIJ_M, ANDER_BIJ_M] = [1.1, 1.6];
const NIET_BETAALD = 'Wat je niet had betaald, ligt weer op het schap.';
const AFGEBROKEN = 'Je liep weg tijdens het betalen. Er is niets afgerekend.';

interface Meldingen {
  bijGekocht?: (wie: string, producten: readonly string[], bon: Bon | null) => void;
  bijMelding?: (tekst: string) => void;
}

/** Houdt bij of de speler binnen is; bij het weggaan ruimt het op wat niet betaald is. */
export function maakBezoek({ breed, diep }: Winkelmaat, staat: Winkelstaat, wie: string, { bijGekocht, bijMelding }: Meldingen) {
  let binnen = false;
  function gaWeg() {
    // Wat al betaald is gaat mee, ook als je er niet op hebt gewacht.
    const besteld = staat.neemBetaaldMee(wie);
    if (besteld.length > 0) bijGekocht?.(wie, besteld, null);
    const betaalde = staat.betaalt(wie) !== null;
    if (staat.vertrek(wie) > 0) bijMelding?.(betaalde ? AFGEBROKEN : NIET_BETAALD);
  }
  return {
    volg({ x, y, z }: Plaats) {
      const ernaast = Math.abs(x) > breed / 2 + 0.4 || z < -diep - 0.4 || Math.abs(y) > 2;
      const nu = !ernaast && z < (binnen ? DREMPEL_BUITEN : DREMPEL_BINNEN);
      if (binnen && !nu) gaWeg();
      binnen = nu;
    },
    /** De wereld gaat dicht: wat je al betaald had, krijg je nog mee. */
    sluit() {
      if (binnen) gaWeg();
      binnen = false;
    },
  };
}

/**
 * Het poortje bij de ingang is alleen dicht voor de speler met onbetaalde spullen. Een vloer weet niet wie eroverheen loopt.
 * Daarom gaat hij open zodra er iemand anders aankomt; glip je dan mee naar buiten, dan liggen je spullen weer op het schap.
 */
export function maakIngang(sluis: Sluis | null, onbetaald: () => boolean) {
  let dicht = false;
  return {
    open: () => !(dicht && onbetaald()),
    zet(speler: Plaats, mensen: readonly Plaats[]) {
      const bij = (ver: number) => ({ x, z }: Plaats) => sluis !== null && Math.hypot(x - sluis.ingang[0], z - sluis.z) < ver;
      dicht = bij(JIJ_BIJ_M)(speler) && !mensen.some(bij(ANDER_BIJ_M));
    },
  };
}
