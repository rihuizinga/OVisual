import type { Punt } from '../../../spoor/spoorpad';
import { legBalk, type Bak, type Plek } from './bak';

/**
 * Letters van losse balkjes, zodat er geen lettertype of afbeelding bij hoeft.
 * Elke streep loopt van plek naar plek in een vak van 3 bij 4.
 */
const STREPEN: Record<string, readonly (readonly [number, number, number, number])[]> = {
  D: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 4, 3, 3], [3, 3, 3, 1], [3, 1, 2, 0], [2, 0, 0, 0]],
  E: [[0, 0, 0, 4], [0, 4, 3, 4], [0, 2, 2.4, 2], [0, 0, 3, 0]],
  B: [[0, 0, 0, 4], [0, 4, 2.6, 4], [2.6, 4, 2.6, 2], [0, 2, 3, 2], [3, 2, 3, 0], [3, 0, 0, 0]],
  O: [[0, 0, 0, 4], [0, 4, 3, 4], [3, 4, 3, 0], [3, 0, 0, 0]],
  L: [[0, 4, 0, 0], [0, 0, 3, 0]],
  K: [[0, 0, 0, 4], [0, 1.6, 3, 4], [1, 2.4, 3, 0]],
};

/** De oostgevel van De Bolk op Buitenwatersloot 3 (BAG), in meters vanaf de zuidoosthoek van het Huis van Delft. */
const GEVEL: readonly [Punt, Punt] = [[-76.3, -52.4], [-84.7, -67.9]];
const TEKST = 'DE BOLK';
/** Hoogte en maat van de letters zijn geschat. */
const [ONDER_Y, LETTER_M] = [4, 0.62];

/** De naam op de gevel, te lezen vanaf de brug en het plein. */
export function legNaam(bak: Bak, [hx, hz]: Punt) {
  const [[ax, az], [bx, bz]] = GEVEL;
  const lengte = Math.hypot(bx - ax, bz - az);
  const [rx, rz] = [(bx - ax) / lengte, (bz - az) / lengte];
  const maat = LETTER_M / 4;
  const breed = (TEKST.length * 4 - 1) * maat;
  // Van buiten gezien loopt de tekst langs de gevel van zuid naar noord.
  const begin = (lengte - breed) / 2;
  const plek = (langs: number, y: number): Plek => [hx + ax + rx * langs - rz * 0.12, ONDER_Y + y, hz + az + rz * langs + rx * 0.12];
  [...TEKST].forEach((letter, i) => {
    for (const [x1, y1, x2, y2] of STREPEN[letter] ?? []) {
      const [van, tot] = [begin + (i * 4 + x1) * maat, begin + (i * 4 + x2) * maat];
      legBalk(bak, plek(van, y1 * maat), plek(tot, y2 * maat), [0.05, 0.1], 'staal', [-rz, 0, rx]);
    }
  });
}
