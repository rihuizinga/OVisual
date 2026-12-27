import { voegSamen, type Vorm } from '../../station/basis/vormen';
import type { Autosoort } from '../typen';
import { bouwBak, type Fijnheid } from './bak';
import { bouwKap } from './kap';
import { MATEN } from './maten';
import { bouwKleinwerk, bouwKoppen, bouwOnderstel } from './onderdelen';

/** Een hele auto als één vorm. Het midden staat op nul en de neus kijkt naar -z, zoals bij hoek 0. */
export function vormAuto(soort: Autosoort, fijn: Fijnheid): Vorm {
  const maat = MATEN[soort];
  const delen = [
    ...bouwBak(maat, fijn), ...bouwKap(maat, fijn), ...bouwOnderstel(maat, fijn), ...bouwKoppen(maat, fijn),
    ...(fijn === 2 ? bouwKleinwerk(maat) : []),
  ];
  return voegSamen(delen).translate(0, 0, -maat.lang / 2);
}
