import { leestijd } from '@/lib/gesprek/tempo';
import type { Plek } from '../typen';
import type { Spreker } from './bezetting';

/** Tussen twee zinnen: iemand moet even snappen wat de ander zei. */
const PAUZE_S = 0.45;

export interface Prater extends Spreker {
  mond: Plek;
}

/** Wat hier nodig is van `maakGeluid`. */
interface Spreekbuis {
  laadGesprek: (gesprek: string, wie: Spreker) => Promise<boolean>;
  zeg: (tekst: string, wie: Spreker, plek: Plek, gesprek?: string) => { duur: number | null; stop: () => void };
}

/** Twee mensen die om en om praten, zodat je ze hoort als je langsloopt. `bijRegel` is voor hun spreekwolkjes. */
export function maakSamenspraak(
  geluid: Spreekbuis, { id, regels }: { id: string; regels: readonly string[] }, praters: readonly [Prater, Prater],
  bijRegel: (regel: { wie: 0 | 1; tekst: string } | null) => void = () => {},
) {
  const gesprek = `samen-${id}`;
  let [nr, rest] = [0, 0];
  let klaar = false;
  let stop = () => {};
  let geladen = false;
  // Lukt laden niet, dan praten ze met babbelklanken.
  void Promise.all(praters.map((prater) => geluid.laadGesprek(gesprek, prater))).then(() => (geladen = true));

  function einde() {
    if (klaar) return;
    klaar = true;
    stop();
    bijRegel(null);
  }

  return {
    /** Elk beeld; onwaar als ze uitgepraat zijn. */
    ververs(sec: number): boolean {
      if (klaar || !geladen) return !klaar;
      rest -= sec;
      if (rest > 0) return true;
      const tekst = regels[nr];
      if (tekst === undefined) {
        einde();
        return false;
      }
      const wie = (nr % 2) as 0 | 1;
      const gezegd = geluid.zeg(tekst, praters[wie], praters[wie].mond, gesprek);
      stop = gezegd.stop;
      rest = (gezegd.duur ?? leestijd(tekst)) + PAUZE_S;
      bijRegel({ wie, tekst });
      nr++;
      return true;
    },
    /** Meteen stil, bijvoorbeeld als hun trein komt. */
    breekAf: einde,
  };
}
