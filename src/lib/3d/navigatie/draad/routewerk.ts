import type { Hindernis, Loopwensen, Plaats } from '../../wereld/typen';
import { maakNavigatie } from '../maakNavigatie';
import { leesVloer, type Vloerpost } from './vloerpost';

/** Wat er naar de rekendraad gaat. Alles komt aan in de volgorde waarin het is verstuurd. */
export type Opdracht =
  | { soort: 'erbij'; deel: number; vloeren: Vloerpost[]; hindernissen: readonly Hindernis[] }
  | { soort: 'weg'; deel: number }
  /** `dicht`: de deuren en poortjes die nu dicht zijn. */
  | { soort: 'vraag'; vraag: number; van: Plaats; naar: Plaats; wensen: Loopwensen; dicht: readonly string[] };

export interface Antwoord {
  vraag: number;
  route: Plaats[] | null;
  /** Lukte het niet omdat er een dicht poortje stond en er geen kaart was? */
  zonderKaart: boolean;
}

export const deurnaam = (deel: number, nummer: number): string => `${deel}/${nummer}`;

/** Houdt in de rekendraad dezelfde wereld bij als in beeld, en zoekt daar de routes. */
export function maakRoutewerk(antwoord: (uit: Antwoord) => void) {
  // Hier hapert niets, dus elke stap door de hal alvast onthouden kost alleen maar geheugen.
  const navigatie = maakNavigatie(undefined, false);
  const delen = new Map<number, () => void>();
  let dicht: ReadonlySet<string> = new Set();
  return {
    doe(opdracht: Opdracht): void {
      if (opdracht.soort === 'erbij') {
        const { deel, hindernissen } = opdracht;
        const vloeren = opdracht.vloeren.map((vloer, i) => leesVloer(vloer, () => !dicht.has(deurnaam(deel, i))));
        delen.set(deel, navigatie.voegToe({ vloeren, hindernissen }));
      } else if (opdracht.soort === 'weg') {
        delen.get(opdracht.deel)?.();
        delen.delete(opdracht.deel);
      } else {
        dicht = new Set(opdracht.dicht);
        const eerder = navigatie.zonderKaart();
        const route = navigatie.route(opdracht.van, opdracht.naar, opdracht.wensen);
        antwoord({ vraag: opdracht.vraag, route, zonderKaart: navigatie.zonderKaart() > eerder });
      }
    },
    /** Zoekt alvast uit hoe alles aansluit, voor als er even geen vraag is. */
    vooruit: navigatie.werk,
  };
}
