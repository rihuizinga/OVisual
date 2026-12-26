import { band, laagdoor, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf } from '../dsp';
import { rond, slag } from '../winkel';

/** Deur van een tram of metro: eigen waarschuwingstoontjes, schuiven en een rubberen klap. */
function railsdeur(rate: number, zaad: number, { hz, keer, schuift }: { hz: number; keer: number; schuift: number }): Golf {
  const toeval = maakToeval(zaad);
  const ruis = witteRuis(toeval);
  const [rol, klap] = [band(680 * rond(toeval, 0.12), rate, 0.9), band(170, rate, 1.2)];
  const begin = keer * 0.24;
  const dicht = begin + schuift * rond(toeval, 0.08);
  const piep = (u: number) => (sinus(hz, u) + 0.2 * sinus(hz * 2, u)) * zacht(0, 0.006, u) * zacht(0.13, 0.1, u);
  return opPiek(maakGolf(dicht + 0.35, rate, (t) => {
    const wit = ruis();
    return (t < begin ? piep(t % 0.24) * 0.45 : 0) + rol(wit) * zacht(begin, begin + 0.12, t) * zacht(dicht, dicht - 0.12, t) * 0.8
      + klap(wit) * (slag(t - dicht, 0.05) + 0.5 * slag(t - dicht - 0.07, 0.03)) * 2.4;
  }), rate, 0.4);
}
export const tramdeur = (rate: number, zaad: number) => railsdeur(rate, 730 + zaad, { hz: 987.77, keer: 2, schuift: 1.1 });
export const metrodeur = (rate: number, zaad: number) => railsdeur(rate, 740 + zaad, { hz: 739.99, keer: 3, schuift: 0.85 });

/** Tram over een wissel of kruising: twee draaistellen, elk met twee assen die over een gat in de rail slaan. */
export function wissel(rate: number, zaad: number): Golf {
  const toeval = maakToeval(750 + zaad);
  const ruis = witteRuis(toeval);
  const [staal, dreun] = [band(1050 * rond(toeval), rate, 2.2), laagdoor(260, rate)];
  const slagen = [0, 0.16, 0.72, 0.88].map((begin) => ({ begin: begin * rond(toeval, 0.05) + 0.01, hard: 0.7 + toeval() * 0.3 }));
  return opPiek(maakGolf(1.35, rate, (t) => {
    const wit = ruis();
    return slagen.reduce((som, { begin, hard }) => {
      const u = t - begin;
      const rail = u > 0 ? sinus(530, u) * slag(u, 0.09) * 0.12 : 0;
      return som + (staal(wit) * slag(u, 0.03) * 1.6 + dreun(wit) * slag(u, 0.07) * 2.4 + rail) * hard;
    }, 0);
  }), rate, 0.42);
}

/** Lucht die een metro voor zich uit duwt als hij het station in komt. */
export function metrowind(rate: number, zaad: number): Golf {
  const ruis = witteRuis(maakToeval(760 + zaad));
  const [laag, midden] = [laagdoor(320, rate), band(700, rate, 0.8)];
  return opPiek(maakGolf(4, rate, (t) => {
    const wit = ruis();
    const golf = zacht(0, 2.2, t) * zacht(4, 2.6, t);
    return (laag(wit) * 1.4 + midden(wit) * golf * 0.6) * golf;
  }), rate, 0.36);
}
