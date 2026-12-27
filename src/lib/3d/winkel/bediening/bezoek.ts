import type { Bon } from '@/lib/winkel/kassa';
import type { Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Plaats } from '../../wereld/typen';
import type { Sluis, Winkelmaat } from '../indeling/typen';

/** Buiten deze strook voor de deur ben je de winkel uit. */
const [DREMPEL_BINNEN, DREMPEL_BUITEN] = [-0.3, 0.55];
/** Zo dicht bij het poortje sta je ervoor, en zo dichtbij komt iemand anders eraan. */
const [JIJ_BIJ_M, ANDER_BIJ_M] = [1.1, 1.6];
/** Zo dicht bij de uitgang valt het op dat je nog iets vasthoudt. */
const BIJ_UITGANG_M = 1.1;
export const HAAL_BON = 'Je bonnetje hangt nog uit de kassa. Pak het daar, dan gaat het poortje open.';
const NIET_BETAALD = 'Wat je niet had betaald, ligt weer op het schap.';
const AFGEBROKEN = 'Je liep weg tijdens het betalen. Er is niets afgerekend.';

interface Meldingen {
  bijGekocht?: ((wie: string, producten: readonly string[], bon: Bon | null) => void) | undefined;
  bijMelding?: ((tekst: string) => void) | undefined;
}

/** Diegene gaat weg. Wat al betaald is gaat mee, ook als je er niet op hebt gewacht; de rest gaat terug. */
export function neemAfscheid(staat: Winkelstaat, wie: string, { bijGekocht, bijMelding }: Meldingen, nietBetaald: string): number {
  const besteld = staat.neemBetaaldMee(wie);
  if (besteld.length > 0) bijGekocht?.(wie, besteld, null);
  const betaalde = staat.betaalt(wie) !== null;
  const terug = staat.vertrek(wie);
  if (terug > 0) bijMelding?.(betaalde ? AFGEBROKEN : nietBetaald);
  return terug;
}

/** Houdt bij of de speler binnen is; bij het weggaan ruimt het op wat niet betaald is. */
export function maakBezoek(
  { breed, diep, sluis }: Winkelmaat & { sluis?: Sluis | null }, staat: Winkelstaat, wie: string, { bijGekocht, bijMelding }: Meldingen,
) {
  let [binnen, gezegd] = [false, false];
  const gaWeg = () => neemAfscheid(staat, wie, { bijGekocht, bijMelding }, NIET_BETAALD);
  /** Eén keer per keer dat je zonder te betalen of zonder bonnetje naar de uitgang loopt. */
  function letOp({ x, z }: Plaats) {
    const bij = Boolean(sluis) && Math.hypot(x - sluis!.uitgang[0], z - sluis!.z) < BIJ_UITGANG_M;
    const [onbetaald, zonderBon] = [staat.dingen(wie).length > 0, staat.bonnen.gleuf(wie) !== null];
    if (bij && !gezegd && onbetaald) staat.dienst('nietBetaald', wie);
    else if (bij && !gezegd && zonderBon && !staat.poortOpen()) bijMelding?.(HAAL_BON);
    gezegd = bij && (gezegd || onbetaald || zonderBon);
  }
  return {
    volg(ik: Plaats) {
      const { x, y, z } = ik;
      const ernaast = Math.abs(x) > breed / 2 + 0.4 || z < -diep - 0.4 || Math.abs(y) > 2;
      const nu = !ernaast && z < (binnen ? DREMPEL_BUITEN : DREMPEL_BINNEN);
      if (binnen && !nu && gaWeg() > 0) staat.dienst('nietBetaald', wie);
      binnen = nu;
      if (binnen) letOp(ik);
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
