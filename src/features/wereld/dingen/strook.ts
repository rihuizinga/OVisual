/** Onder de kop van het scherm. */
export const BOVEN_PX = 72;
/** Een verborgen tekst voor de schermlezer is hooguit zo hoog. */
const LEEG_PX = 1;
const TUSSEN_PX = 10;

/** Berichten en de omroep hebben bovenin hun eigen strook. Vanaf hier mag er iets anders staan; zonder bericht is dat onder de kop. */
export function onderBerichten(ruimte: HTMLElement): number {
  const strook = ruimte.querySelector<HTMLElement>('[data-berichten]');
  const vol = strook && [...strook.children].some((deel) => (deel as HTMLElement).offsetHeight > LEEG_PX);
  return vol ? Math.max(BOVEN_PX, strook.offsetTop + strook.offsetHeight + TUSSEN_PX) : BOVEN_PX;
}
