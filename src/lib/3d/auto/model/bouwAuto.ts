import { voegSamen, type Vorm } from '../../station/basis/vormen';
import type { Autosoort } from '../typen';
import { bouwBak, type Fijnheid } from './bak';
import { bouwKap } from './kap';
import { MATEN } from './maten';
import { bouwKleinwerk, bouwKoppen, bouwOnderstel, bouwWiel } from './onderdelen';

/** Het wiel van dichtbij, met de as op nul en de buitenkant naar +x. Voor een andere auto rek je het uit. */
export const WIEL_M = MATEN.hatchback.wiel;
export const vormWiel = (fijn: 1 | 2): Vorm => voegSamen(bouwWiel({ wiel: WIEL_M }, fijn));

/** Een auto als één vorm, van dichtbij zonder wielen. Het midden staat op nul en de neus kijkt naar -z, zoals bij hoek 0. */
export function vormAuto(soort: Autosoort, fijn: Fijnheid): Vorm {
  const maat = MATEN[soort];
  const delen = [
    ...bouwBak(maat, fijn), ...bouwKap(maat, fijn), ...bouwOnderstel(maat, fijn), ...bouwKoppen(maat, fijn),
    ...(fijn === 2 ? bouwKleinwerk(maat) : []),
  ];
  return voegSamen(delen).translate(0, 0, -maat.lang / 2);
}
