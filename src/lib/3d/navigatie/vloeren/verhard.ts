import type { Wegdeel } from '../../../wegen/grond';
import { oppervlak } from '../../../wegen/grenzen';
import type { Punt } from '../../spoor/spoorpad';
import type { Werk } from '../werk';
import { legSpoorruimte } from './spoorruimte';
import type { Straatkaart } from './straatvloeren';

/** Bestrating die geen weg heet, zoals een voorplein. Erf, zand en grind tellen niet mee: dat is vaak een tuin of een bouwplaats. */
const BESTRATING = /^open verharding$|klinkers|straatstenen|tegels|sierbestrating/;
/** Zo dicht bij een spoor telt geen bestrating mee, ook niet een plaat naast de rails. */
const SPOOR_M = 3;
/** Een plein is hooguit zo groot; daarboven is het meestal een bedrijfsterrein. */
const GROOTST_M2 = 5000;

const punten = ({ randen }: Pick<Wegdeel, 'randen'>) => randen[0]!.map(([lat, lng]) => `${lat}/${lng}`);

/**
 * Bestrating die vastzit aan een stoep is ook stoep. De kaart noemt een stationsplein soms alleen "open verharding"; zonder vloer
 * zie je daar gewone stenen waar je niet op kunt lopen. Wat aan elkaar grenst, deelt op de kaart precies dezelfde punten.
 */
export function* werkVerhard({ wegdelen, terrein, plattegrond, naar }: Straatkaart, isStoep: (deel: Wegdeel) => boolean): Werk<Wegdeel[]> {
  const kans = terrein.filter(({ laag, functie, hoogte, oppervlak: steen, randen }) =>
    laag === 'onbegroeid' && !functie && hoogte === 0 && !!randen[0] && BESTRATING.test(steen ?? ''));
  if (kans.length === 0) return [];
  const stoep = new Set(wegdelen.filter((deel) => deel.hoogte === 0 && isStoep(deel)).flatMap(punten));
  yield;
  const spoor = yield* legSpoorruimte(plattegrond.sporen.filter(({ soort }) => soort === 'trein').map(({ lijn }) => lijn.map(naar)));
  const vrij = (ring: readonly Punt[]) => ring.every((b, i) => {
    const a = ring.at(i - 1)!;
    const delen = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    return Array.from({ length: delen }, (_, j) => (j + 1) / delen)
      .every((t) => spoor.tot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) > SPOOR_M);
  });
  const uit: Wegdeel[] = [];
  for (const deel of kans) {
    yield;
    const samen = new Set(punten(deel).filter((punt) => stoep.has(punt)));
    if (samen.size < 2) continue;
    const ring = deel.randen[0]!.map(([lat, lng]) => naar([lat, lng]));
    if (Math.abs(oppervlak(ring)) > GROOTST_M2 || !vrij(ring)) continue;
    uit.push({ soort: 'voetgebied', verharding: null, functie: 'voetpad', oppervlak: deel.oppervlak, hoogte: 0, randen: deel.randen });
  }
  return uit;
}
