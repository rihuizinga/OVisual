import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { maakKlapper, type Klapper } from '../publiek/klappen';
import type { Klapklank } from '../publiek/publiek';
import type { Optreden } from '../publiek/typen';
import type { Handeling, Stand } from '../wereld/typen';

/** Zo lang na de laatste toon kun je nog klappen. */
const NA_S = 8;
/** Loop je weg, dan houd je op met klappen. */
const STAP_M = 0.25;
/** Jouw handen, naast die van de reizigers. */
const MIJN_HANDEN = 5;
const HANDEN_M = 1.15;

interface Opzet {
  optreden: Pick<Optreden, 'slot'>;
  ik: () => Stand;
  klank?: Klapklank;
  /** Speelt er nu een ander? */
  gast: () => boolean;
}

/** Zelf klappen voor een ander die speelt of net klaar is. */
export function maakKlapbeurt({ optreden, ik, klank = () => {}, gast }: Opzet) {
  const toeval = maakGemengdToeval(29);
  let [klapper, van, geklapt]: [Klapper | null, Stand, number] = [null, ik(), 0];
  let [nog, gezien, wasGast] = [0, 0, false];

  function begin() {
    [klapper, van, geklapt] = [maakKlapper('vol', toeval), { ...ik() }, 0];
  }
  return {
    handelingen: (): Handeling[] => (!klapper && (gast() || nog > 0) ? [{ id: 'klap', naam: 'Klap mee', doe: begin }] : []),
    /** Elk beeld; geeft terug hoe je handen erbij staan zolang je klapt. */
    ververs(sec: number): { gebaar?: 'klappen'; klap?: number } {
      const nr = optreden.slot()?.nr ?? 0;
      nog = nr !== gezien && wasGast ? NA_S : nog - sec;
      [gezien, wasGast] = [nr, gast()];
      if (!klapper) return {};
      const [hier, stand] = [ik(), klapper.ververs(sec)];
      if (stand.klaar || Math.hypot(hier.x - van.x, hier.z - van.z) > STAP_M) klapper = null;
      if (!klapper) return {};
      if (stand.geklapt > geklapt) klank(MIJN_HANDEN, 0.8, { x: hier.x, y: hier.y + HANDEN_M, z: hier.z });
      geklapt = stand.geklapt;
      return stand.open === null ? {} : { gebaar: 'klappen', klap: stand.open };
    },
  };
}
