import { legVlak, legZijkant, type Bak } from './bak';
import type { Plein } from './kies';

/** Hoogten boven de stoep, geschat. De bestrating ligt een haar boven de gewone straat, zodat ze niet door elkaar flikkeren. */
export const HOOGTE = { lappen: 0.008, muur: 0.36, grond: 0.26, staal: 0.33 } as const;

/** Bestrating, plantvakken met hun muurtjes en de stalen plaat. */
export function legPlein(bak: Bak, { lappen, bedden, muren, platen }: Plein) {
  for (const ringen of lappen) legVlak(bak, ringen, 'lappen', HOOGTE.lappen);
  for (const ringen of bedden) legVlak(bak, ringen, 'grond', HOOGTE.grond);
  for (const [soort, lijst, hoog] of [['baksteen', muren, HOOGTE.muur], ['staal', platen, HOOGTE.staal]] as const) {
    for (const ringen of lijst) {
      legVlak(bak, ringen, soort, hoog);
      legZijkant(bak, ringen, soort, 0, hoog);
    }
  }
}
