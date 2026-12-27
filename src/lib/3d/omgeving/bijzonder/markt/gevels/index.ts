import { MIDDEN_MARKT } from '../neerzetten';
import type { Metselaar } from '../vorm/metselaar';
import { opPlek } from '../vorm/vormen';
import { RIJEN } from './huizen';
import { bouwTop } from './top';

export const { PLEK, KIJKT_NAAR } = MIDDEN_MARKT;

/** De schaduw van een top valt op zijn eigen dak of in die van het huis eronder. */
export const SCHADUWLOOS = true;

/** Toppen op de huizen rond het plein, een rij per stap. */
export const STAPPEN = RIJEN.map(({ plaats: { x, z, graden }, huizen }) => (m: Metselaar, fijn: boolean) => {
  m.in(opPlek(x, 0, z, graden), () => {
    for (const huis of huizen) bouwTop(m, huis, fijn);
  });
});
