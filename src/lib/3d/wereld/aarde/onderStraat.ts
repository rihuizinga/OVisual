import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../typen';

/** Een vloer die ergens op deze diepte ligt, heeft zijn ruimte vlak onder de straat. Dieper zit er nog een plafond tussen. */
const [ONDIEP_M, DIEP_M] = [-0.5, -6];
/** De muren staan net buiten de vloer. */
const MUUR_M = 0.5;

/** Schuift de hoeken naar buiten, weg van het midden. */
function ruimer(vlak: readonly Punt[]): Punt[] {
  const [mx, mz] = [0, 1].map((as) => vlak.reduce((som, punt) => som + punt[as]!, 0) / vlak.length) as [number, number];
  return vlak.map(([x, z]) => {
    const ver = Math.hypot(x - mx, z - mz) || 1;
    return [x + ((x - mx) / ver) * MUUR_M, z + ((z - mz) / ver) * MUUR_M];
  });
}

/** Ruimtes vlak onder de straat, zoals een stalling met zijn helling. Daar mag de luchtfoto onder de straten niet doorheen lopen. */
export const zoekOnderStraat = (vloeren: readonly Vloer[]): Punt[][] => vloeren
  .filter(({ vlak, hoogte }) => vlak.some(([x, z]) => {
    const y = hoogte(x, z);
    return y < ONDIEP_M && y > DIEP_M;
  }))
  .map(({ vlak }) => ruimer(vlak));
