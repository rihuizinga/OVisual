import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import type { Kaarttrap } from './trappen';

const HEK_M = 1.1;
/** Tot hier komt het plafond van de tunnel; daarboven is de koker dicht. */
const TUNNEL_M = 2.75;
const NAAST_M = 0.08;

/** Wanden langs een trap die van het perron of uit de hal de grond in gaat. In de hal staat er al een hek rond de opening. */
export function bouwKoker(plaats: Bouwplaats, { punten, loop, breed }: Kaarttrap, perronY: number, halY: number | null = null) {
  const [yBoven, yOnder] = [loop[0]![1], loop.at(-1)![1]];
  const uitHal = halY !== null && Math.abs(yBoven - halY) < 0.1;
  if ((!uitHal && Math.abs(yBoven - perronY) > 0.3) || yBoven < 0 || yOnder > -2) return;
  const [boven, onder] = [punten[0]!, punten.at(-1)!];
  const lengte = Math.hypot(onder[0] - boven[0], onder[1] - boven[1]);
  const [rv, ru] = [(onder[0] - boven[0]) / lengte, (onder[1] - boven[1]) / lengte];
  const opzij = (weg: number, kant: number): Punt => {
    const ver = kant * (breed / 2 + NAAST_M);
    return [boven[0] + rv * weg - ru * ver, boven[1] + ru * weg + rv * ver];
  };
  const kopwand: Punt[] = [opzij(lengte, -1), opzij(lengte, 1)];
  const zijden = [-1, 1].map((kant): Punt[] => [opzij(0.2, kant), opzij(lengte, kant)]);
  for (const lijn of zijden) plaats.vlak('wand').wand(lijn, yOnder, yBoven);
  plaats.vlak('wand').wand(kopwand, yOnder + TUNNEL_M, yBoven);
  if (uitHal) return;
  for (const lijn of [...zijden, kopwand]) plaats.vlak('glas').wand(lijn, yBoven, yBoven + HEK_M);
}
