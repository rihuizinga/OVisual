/**
 * Letters van losse balkjes, zodat er geen lettertype of afbeelding bij hoeft.
 * Elke streep loopt van plek naar plek in een vak van 3 bij 4.
 */
export const STREPEN: Record<string, readonly (readonly [number, number, number, number])[]> = {
  O: [[0, 0, 0, 4], [0, 4, 3, 4], [3, 4, 3, 0], [3, 0, 0, 0]],
  P: [[0, 0, 0, 4], [0, 4, 3, 4], [3, 4, 3, 2], [3, 2, 0, 2]],
  A: [[0, 0, 1.5, 4], [1.5, 4, 3, 0], [0.6, 1.4, 2.4, 1.4]],
  V: [[0, 4, 1.5, 0], [1.5, 0, 3, 4]],
  R: [[0, 0, 0, 4], [0, 4, 3, 4], [3, 4, 3, 2], [3, 2, 0, 2], [1.4, 2, 3, 0]],
  T: [[0, 4, 3, 4], [1.5, 4, 1.5, 0]],
  I: [[1.5, 0, 1.5, 4]],
};
