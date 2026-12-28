/** Eén zoomwaarde loopt van vlak achter je personage tot hoog boven Nederland. */
export const DICHTST_M = 0;
export const VERST_M = 1400;
/** Vanaf hier laat je personage de grond los. */
export const OPSTIJG_M = 16;
/** Zo dichtbij kijk je door je eigen ogen. */
export const EIGEN_OGEN_M = 1.1;
export const BEGIN_M = 4.6;

const VERST_ACHTER_M = 15;

export const begrens = (waarde: number, laag: number, hoog: number) => Math.min(hoog, Math.max(laag, waarde));

/** Eén stap van het wiel of een kneep; ver weg gaat het met grotere stappen. */
export function zoomMet(zoom: number, factor: number): number {
  const nieuw = zoom < EIGEN_OGEN_M && factor > 1 ? EIGEN_OGEN_M * 1.3 : zoom * factor;
  return begrens(nieuw < EIGEN_OGEN_M ? DICHTST_M : nieuw, DICHTST_M, VERST_M);
}

/** Hoe hoog je vliegt bij deze zoom; 0 is lopen. Begint zacht, zodat opstijgen niet schokt. */
export function vlieghoogte(zoom: number): number {
  const over = Math.max(0, zoom - OPSTIJG_M);
  return over ** 2 / (over + 12);
}

/** Bij welke zoom je zo hoog vliegt. */
export const zoomBij = (hoogte: number) => OPSTIJG_M + (hoogte + Math.sqrt(hoogte ** 2 + 48 * hoogte)) / 2;

/** Afstand tussen camera en personage. Hoog in de lucht blijft het personage dichtbij genoeg om te zien. */
export function cameraAfstand(zoom: number): number {
  if (zoom <= VERST_ACHTER_M) return zoom;
  return VERST_ACHTER_M - Math.min(6, (zoom - VERST_ACHTER_M) / 12);
}

/** In de lucht kijk je steiler naar beneden, zodat je het land onder je ziet. */
export function kijkhoek(zoom: number, eigen: number): number {
  const deel = begrens(vlieghoogte(zoom) / 250, 0, 1);
  return begrens(eigen + deel * 0.35, -0.5, 1.35);
}
