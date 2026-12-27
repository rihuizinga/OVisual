import type { Houding } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Autosoort } from '../typen';
import type { Autogrond } from './ondergrond';
import { schuifOp, type Autorit } from './rijden';

/** Zo hard kan hij remmen, en zoveel meter voor iemand staat hij stil. */
const [REMMEN_MS2, TUSSEN_M] = [5.5, 1.2];
/** Zo ver kijkt hij minstens en hooguit vooruit, in stapjes. */
const [ZICHT_MIN_M, ZICHT_MAX_M, STAP_M] = [4, 28, 0.6];
/** Zoveel ruimte krijgt iemand naast de auto; bij hard rijden iets meer. */
const OPZIJ_M = 0.45;
/** Zoveel seconden vooruit kijken we waar iemand dan loopt of fietst. */
const VOORUIT_S = 1.6;
/** Voor een muur of boom rijdt hij niet sneller dan hij nog kan remmen. */
const MUUR_M = 0.25;

type Mens = Pick<Houding, 'x' | 'y' | 'z' | 'hoek' | 'snelheid'>;

const snelheidVoor = (ruimte: number) => Math.sqrt(2 * REMMEN_MS2 * Math.max(0, ruimte));

/** Komt iemand binnen de breedte van de auto, nu of tegen de tijd dat de auto er is? */
function inDeWeg({ x, z, hoek }: Pick<Autorit, 'x' | 'z' | 'hoek'>, mens: Mens, straks: number, half: number): boolean {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  const [mx, mz] = [Math.sin(mens.hoek) * mens.snelheid, -Math.cos(mens.hoek) * mens.snelheid];
  return [0, straks].some((sec) => {
    const [dx, dz] = [mens.x + mx * sec - x, mens.z + mz * sec - z];
    return Math.abs(dx * s - dz * c) <= STAP_M && Math.abs(dx * c + dz * s) < half;
  });
}

/**
 * Hoe hard de auto nog mag voor wie er op zijn weg loopt of fietst, en voor wat er staat. Hij volgt de bocht die je stuurt, dus
 * wie naast de weg staat, houdt je niet tegen. Zo wordt niemand aangereden.
 */
export function maakVoorzichtig(mensen: () => readonly Mens[], soort: Autosoort, grond: Autogrond) {
  const { lang, breed, wielbasis } = MATEN[soort];
  return (rit: Autorit, vooruit: boolean): number => {
    const vaart = Math.abs(rit.snelheid);
    const zicht = Math.min(ZICHT_MAX_M, ZICHT_MIN_M + vaart * 0.5 + vaart ** 2 / (2 * REMMEN_MS2));
    const bereik = zicht + lang + VOORUIT_S * 5;
    const dichtbij = mensen().filter(({ x, y, z }) => Math.hypot(x - rit.x, z - rit.z) < bereik && Math.abs(y - rit.y) < 2);
    const kant = vooruit ? 1 : -1;
    const half = breed / 2 + OPZIJ_M + vaart * 0.02;
    // Van het midden naar de bumper; daarna verder langs de bocht.
    for (let ver = 0; ver < zicht; ver += STAP_M) {
      const plek = schuifOp(rit, kant * ver, rit.stuur, wielbasis);
      const [s, c] = [Math.sin(plek.hoek) * kant, Math.cos(plek.hoek) * kant];
      const bumper = { x: plek.x + (s * lang) / 2, z: plek.z - (c * lang) / 2, hoek: plek.hoek };
      const straks = Math.min(VOORUIT_S, ver / Math.max(1, vaart));
      if (dichtbij.some((mens) => inDeWeg(bumper, mens, straks, half))) return snelheidVoor(ver - TUSSEN_M);
      const r = breed / 2 - 0.1;
      const vast = grond.botst(bumper.x - s * r, bumper.z + c * r, r) || grond.hoogte(bumper.x, bumper.z) === null;
      // Vlak ervoor mag je stapvoets verder: dan kun je er nog langs sturen.
      if (vast) return Math.max(1.2, snelheidVoor(ver - MUUR_M));
    }
    return Infinity;
  };
}
