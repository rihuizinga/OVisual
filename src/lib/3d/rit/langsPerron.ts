import type { PadPlek, Punt } from '../spoor/spoorpad';
import { ligtIn } from '../spoor/wereld';

/** Zo ver mag de trein van het bord op de kaart af stoppen, en in stappen van zoveel meter. */
const [SCHUIF_M, STAP_M] = [80, 2];
/** Waar we langs de trein kijken of er perron ligt, en hoe ver uit het midden van het spoor. */
const [OM_DE_M, EIND_M, OPZIJ_M] = [6, 3, 2.4];

interface Baanplek {
  plekOp: (langs: number) => PadPlek;
  /** Plek van de neus als de trein bij het spoorbord stopt. */
  stop: number;
}

/**
 * Een echte trein stopt met al zijn deuren langs het perron. De kaart kent alleen het spoorbord; daarom schuiven we de trein zo min
 * mogelijk op tot hij er zo goed mogelijk langs staat. `kant` 1 is een perron rechts van de rijrichting. Geeft de nieuwe `stop`.
 */
export function schuifLangsPerron({ plekOp, stop }: Baanplek, lengte: number, kant: 1 | -1, perrons: readonly (readonly Punt[])[]): number {
  const plekken = Array.from({ length: Math.floor((lengte - 2 * EIND_M) / OM_DE_M) + 1 }, (_, i) => EIND_M + i * OM_DE_M);
  plekken.push(lengte - EIND_M);
  const langsPerron = (neus: number) => plekken.filter((achter) => {
    const { x, z, dx, dz } = plekOp(neus - achter);
    const naast: Punt = [x - dz * kant * OPZIJ_M, z + dx * kant * OPZIJ_M];
    return perrons.some((vlak) => ligtIn(naast, vlak));
  }).length;
  let [beste, raak] = [stop, langsPerron(stop)];
  for (let ver = STAP_M; ver <= SCHUIF_M && raak < plekken.length; ver += STAP_M) {
    for (const neus of [stop - ver, stop + ver]) {
      const aantal = langsPerron(neus);
      if (aantal > raak) [beste, raak] = [neus, aantal];
    }
  }
  return beste;
}
