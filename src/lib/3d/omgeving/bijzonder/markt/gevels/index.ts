import type { Metselaar } from '../vorm/metselaar';
import { opPlek } from '../vorm/vormen';
import { RIJEN } from './huizen';
import { bouwTop } from './top';

/** Midden van de Markt; de vormen staan recht op het noorden. */
export const PLEK = { lat: 52.0117, lng: 4.3594 };
export const KIJKT_NAAR = 180;

/** Toppen op de huizen rond het plein, een rij per stap. */
export const STAPPEN = RIJEN.map(({ plaats: { x, z, graden }, huizen }) => (m: Metselaar, fijn: boolean) => {
  m.in(opPlek(x, 0, z, graden), () => {
    for (const huis of huizen) bouwTop(m, huis, fijn);
  });
});
