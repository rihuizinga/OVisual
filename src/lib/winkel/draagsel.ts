import type { Bon } from './kassa';
import { BALIE, type Winkelstaat } from './winkelstaat';

/** Wat iemand zichtbaar bij zich heeft: los in de hand, in een mandje van de winkel of in een papieren tas. */
export interface Draagsel {
  soort: 'los' | 'mandje' | 'tas';
  producten: readonly string[];
}

/** Meer past er niet in een hand; de rest zit dan in iemands eigen tas. */
const IN_EEN_HAND = 2;

/** Onthoudt wat iedereen gekocht heeft, zodat je ook na het betalen ziet wat ze meenemen. */
export function maakDraagboek(staat: () => Winkelstaat) {
  const gekocht = new Map<string, { producten: readonly string[]; tas: boolean }>();
  return {
    /** Zonder bon was het al betaald, en is het nu opgehaald. */
    koop(wie: string, producten: readonly string[], bon: Bon | null) {
      const oud = gekocht.get(wie);
      gekocht.set(wie, { producten: [...(oud?.producten ?? []), ...producten], tas: (oud?.tas ?? false) || (bon?.bedrag.tas ?? 0) > 0 });
    },
    /** Van het schap gepakt en nog niet betaald. Wat je aan de balie bestelt, heb je nog niet in handen. */
    onbetaald(wie: string): Draagsel | null {
      const producten = staat().dingen(wie).filter(({ vak }) => vak !== BALIE).map(({ product }) => product);
      if (staat().heeftMandje(wie)) return { soort: 'mandje', producten };
      return producten.length > 0 ? { soort: 'los', producten } : null;
    },
    betaald(wie: string): Draagsel | null {
      const { producten = [], tas = false } = gekocht.get(wie) ?? {};
      if (producten.length === 0) return null;
      return tas ? { soort: 'tas', producten } : { soort: 'los', producten: producten.slice(-IN_EEN_HAND) };
    },
    vergeet: (wie: string) => void gekocht.delete(wie),
  };
}

export type Draagboek = ReturnType<typeof maakDraagboek>;
