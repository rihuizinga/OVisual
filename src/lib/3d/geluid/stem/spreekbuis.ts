import type { Motor } from '../motor/motor';
import type { Plek, Zone } from '../typen';
import { stemVan, type Spreker, type Stemmen } from './stemmen';

export interface Gezegd {
  /** Seconden, om het spreekwolkje gelijk te laten lopen; null als er geen opname is, houd dan de leestijd aan. */
  duur: number | null;
  /** Meteen stil, bijvoorbeeld als iemand onderbroken wordt. */
  stop: () => void;
}

interface Omgeving {
  motor: () => Motor | null;
  stemmen: Stemmen;
  zone: () => Zone;
  babbel: (tekst: string, wie: Spreker, plek: Plek) => void;
}

/** Laat mensen praten: met hun eigen stem als de zin is ingesproken, anders met babbelklanken. */
export function maakSpreekbuis({ motor, stemmen, zone, babbel }: Omgeving) {
  return {
    /** Doe dit zodra een gesprek begint of twee praters in de buurt komen. Onwaar als er geen opname van is. */
    laadGesprek: async (gesprek: string, wie: Spreker): Promise<boolean> => {
      const stem = stemVan(wie);
      return stem !== null && (await stemmen.laad(gesprek, stem.bank)) !== null;
    },
    /** Zet zinnen klaar die zo kunnen komen, zoals de reacties op elk antwoord dat je kunt kiezen. */
    bereidVoor(gesprek: string, wie: Spreker, teksten: readonly string[]) {
      const [kaart, stem] = [motor(), stemVan(wie)];
      if (kaart && stem) teksten.forEach((tekst) => void stemmen.pakUit(kaart.ctx, gesprek, stem.bank, tekst));
    },
    zeg(tekst: string, wie: Spreker, plek: Plek, gesprek?: string): Gezegd {
      const [kaart, stem] = [motor(), stemVan(wie)];
      const lengte = kaart && stem && gesprek ? stemmen.duur(gesprek, stem.bank, tekst) : null;
      if (!kaart || !stem || !gesprek || lengte === null) {
        babbel(tekst, wie, plek);
        return { duur: null, stop() {} };
      }
      const { bank, tempo } = stem;
      let gestopt = false;
      let breekAf: (() => void) | null = null;
      void stemmen.pakUit(kaart.ctx, gesprek, bank, tekst).then((buffer) => {
        if (gestopt) return;
        if (buffer) breekAf = kaart.spreek({ buffer, tempo, plek, zone: zone() });
        else babbel(tekst, wie, plek);
      });
      return {
        duur: lengte / tempo,
        stop() {
          gestopt = true;
          breekAf?.();
        },
      };
    },
  };
}
