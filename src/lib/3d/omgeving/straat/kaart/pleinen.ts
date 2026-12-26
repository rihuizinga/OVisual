import type { Coordinaat } from '@/services/ov/types';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import type { Gronddeel } from '../typen';

type Kleur = NonNullable<Gronddeel['kleur']>;

/**
 * De Markt in Delft. De kaart kent elke baan klinkers, maar niet de kleur. De verhouding tussen zand en baan is gemeten op de
 * luchtfoto's van 2021 en 2024, toen er geen kramen stonden; hoe licht het geheel is, past bij onze andere straten.
 */
const [ZAND, BAAN, CIRKEL]: Kleur[] = [[0.196, 0.176, 0.149], [0.141, 0.13, 0.118], [0.3, 0.305, 0.3]];
/** Een baan is 2,2 meter breed en minstens 14 meter lang. */
const [SMALST_M, BREEDST_M, KORTST_M] = [1.9, 2.5, 14];
const CIRKEL_M = 5;
const TEGEL_M2 = 2;

/** Middens en stralen van pleinen waarvan we de bestrating precies kennen. */
const MARKT = { midden: { lat: 52.01177, lng: 4.35938 }, straal: 62 };

const lengteVan = (ring: readonly Punt[]) =>
  Math.max(...ring.map(([x, z]) => Math.max(...ring.map(([a, b]) => Math.hypot(a - x, b - z)))));

function opMarkt(deel: Gronddeel): Gronddeel {
  const ring = deel.ringen[0]!;
  const [maat, lengte] = [Math.abs(oppervlak(ring)), lengteVan(ring)];
  const breedte = maat / lengte;
  if (deel.soort.startsWith('klinker')) {
    const isBaan = lengte > KORTST_M && breedte > SMALST_M && breedte < BREEDST_M;
    return isBaan ? { ...deel, kleur: BAAN } : { ...deel, soort: 'pleinkeper', kleur: ZAND };
  }
  if (deel.soort === 'natuursteen' && lengte < CIRKEL_M && breedte > lengte / 2) return { ...deel, kleur: CIRKEL };
  // Kleine lichte tegels, op vaste afstand tussen de banen.
  return deel.soort === 'asfalt' && maat < TEGEL_M2 ? { ...deel, soort: 'natuursteen', kleur: CIRKEL } : deel;
}

/** Geeft bekende pleinen hun eigen bestrating. */
export function kleurPleinen(delen: readonly Gronddeel[], midden: Coordinaat): Gronddeel[] {
  const [mx, mz] = maakProjectie(midden)([MARKT.midden.lat, MARKT.midden.lng]);
  return delen.map((deel) => {
    const ring = deel.ringen[0];
    if (!ring || deel.peil !== 'hoog') return deel;
    const ver = Math.hypot(...([0, 1] as const).map((as) => ring.reduce((som, punt) => som + punt[as], 0) / ring.length - [mx, mz][as]!));
    return ver < MARKT.straal ? opMarkt(deel) : deel;
  });
}
