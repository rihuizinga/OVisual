import type { Ruimte } from '../plaats/ruimte';
import { tast } from './tasten';

/** Hoe hoog het gebouw op een plek is; min oneindig als er niets staat. */
export type Dakhoogte = (x: number, z: number) => number;

/** Staat hier een gebouw? Van de straat tot het dak. */
export const onderDak = (dak: Dakhoogte) => (x: number, y: number, z: number) => y > 0 && y < dak(x, z);

/** Vlieg je, dan blijft de camera ook uit de huizen die hoger zijn dan de kaart weet. Op straat is dat niet nodig. */
export function metDaken(ruimte: Ruimte, dak: Dakhoogte, vliegt: () => boolean): Ruimte {
  const vrijVanDaken = tast(onderDak(dak));
  const vrij = ruimte.vrij ?? tast(ruimte.dicht);
  return {
    ...ruimte,
    vrij(van, richting, ver) {
      const rest = vrij(van, richting, ver);
      return vliegt() ? vrijVanDaken(van, richting, rest) : rest;
    },
  };
}
