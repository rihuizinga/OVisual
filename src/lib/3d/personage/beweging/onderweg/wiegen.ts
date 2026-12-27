import type { Stand } from '../../../wereld/typen';
import { POSE, VOET, type Pose } from '../pose';
import type { Ritgevoel } from './ritgevoel';

/** Zo snel vangt iemand een schok op, en zo snel zet het lijf zich schrap, in seconden. */
const [VANGT_S, SCHRAP_S] = [0.14, 0.7];
/** Hoe ver iemand helt per m/s², in radialen, en hoeveel de eerste schok telt tegenover het schrap zetten. */
const [HELT, SCHOK] = [0.075, 1.5];
/** Wie een paal vasthoudt, zwaait minder ver door. */
const VAST = 0.7;
/** Tot deze vaart wordt het schudden sterker. */
const VOL_MS = 25;
/** Van de enkels tot de heup, in de maat van het lijf. */
const BEEN_M = 0.86;

/** Meewiegen met de trein. Eerst gaat het lijf met de schok mee, dan leunt het ertegenin, zoals je dat zelf ook doet. */
export function maakWieger() {
  const [traag, helt] = [[0, 0], [0, 0]] as [[number, number], [number, number]];
  let schudt = 0;
  return {
    volg({ hoek, rit }: Stand & { rit?: Ritgevoel }, sec: number) {
      const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
      const [x, z] = [rit?.x ?? 0, rit?.z ?? 0];
      const [snel, langzaam] = [1 - Math.exp(-sec / VANGT_S), 1 - Math.exp(-sec / SCHRAP_S)];
      for (const k of [0, 1] as const) {
        const nu = k === 0 ? c * x + s * z : s * x - c * z;
        traag[k] += (nu - traag[k]) * langzaam;
        helt[k] += ((traag[k] - SCHOK * (nu - traag[k])) * HELT - helt[k]) * snel;
      }
      schudt += (Math.min(1, (rit?.vaart ?? 0) / VOL_MS) - schudt) * langzaam;
    },
    /** `zit` van 0 tot 1: op een stoel wiegt alleen de romp, een beetje. */
    zet(p: Pose, tijd: number, eigen: number, zit: number, vast: number) {
      const sterk = 1 - (1 - VAST) * vast;
      const tril = schudt * 0.006;
      const rechts = helt[0] * sterk + tril * Math.sin(tijd * 5.1 + eigen * 6) + tril * Math.sin(tijd * 2.3 + eigen * 11);
      const voor = helt[1] * sterk + tril * 0.7 * Math.sin(tijd * 3.7 + eigen * 9);
      const staat = 1 - zit;
      p[POSE.bekkenX]! += staat * BEEN_M * rechts;
      p[POSE.bekkenZ]! -= staat * BEEN_M * voor;
      p[POSE.bekkenY]! -= staat * (0.5 * BEEN_M * (rechts * rechts + voor * voor) + 0.008 * schudt);
      p[POSE.rugRol]! -= rechts * (0.55 * staat + 0.4 * zit);
      p[POSE.rugBuig]! -= voor * (0.55 * staat + 0.35 * zit);
      // Het hoofd blijft recht.
      p[POSE.hoofdRol]! += rechts * 0.35;
      p[POSE.hoofdKnik]! += voor * 0.35;
      // In een rijdende trein sta je breder.
      for (const [voet, kant] of [[POSE.voetL, -1], [POSE.voetR, 1]] as const) {
        p[voet + VOET.x]! += staat * schudt * kant * 0.045;
        p[voet + VOET.z]! += staat * schudt * kant * (eigen > 0.5 ? 0.035 : -0.035);
      }
    },
  };
}
