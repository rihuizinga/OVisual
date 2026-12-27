import { maakGolf, opPiek, sinus, zacht, type Golf } from '../dsp';

/** Het apparaatje van de conducteur is klein: vooral hoge tonen, zonder galm. */
const toon = (hz: number, sec: number) => (u: number) =>
  (sinus(hz, u) + 0.3 * sinus(hz * 3, u)) * zacht(0, 0.004, u) * zacht(sec, sec - 0.02, u);

/** Kaartje is goed: een kort tikje en meteen een hogere piep. */
export function kaartGoed(rate: number): Golf {
  const [laag, hoog] = [toon(1318.51, 0.05), toon(1975.53, 0.11)];
  return opPiek(maakGolf(0.22, rate, (t) => laag(t) + hoog(t - 0.07)), rate, 0.32);
}

/** Kaartje is niet goed: drie keer dezelfde lage piep, zonder te schrikken. */
export function kaartFout(rate: number): Golf {
  const piep = toon(523.25, 0.12);
  return opPiek(maakGolf(0.62, rate, (t) => piep(t) + piep(t - 0.18) + piep(t - 0.36)), rate, 0.34);
}
