/** Onder de kop van het scherm. */
export const BOVEN_PX = 72;
/** Een verborgen tekst voor de schermlezer is hooguit zo hoog. */
const LEEG_PX = 1;
const TUSSEN_PX = 10;

/**
 * Komt iets dat hier begint over het ronde kaartje linksboven? Dan begint het eronder. Zo blijven het kaartje en de knoppen allebei
 * te zien en te raken.
 */
export function onderKaartje(ruimte: HTMLElement, links: number, boven: number): number {
  const kaartje = ruimte.querySelector('[data-kaartje]')?.getBoundingClientRect();
  if (!kaartje) return boven;
  const { left, top } = ruimte.getBoundingClientRect();
  return links < kaartje.right - left + TUSSEN_PX ? Math.max(boven, kaartje.bottom - top + TUSSEN_PX) : boven;
}

/** Berichten en de omroep hebben bovenin hun eigen strook. Vanaf hier mag er iets anders staan; zonder bericht is dat onder de kop. */
export function onderBerichten(ruimte: HTMLElement): number {
  const strook = ruimte.querySelector<HTMLElement>('[data-berichten]');
  const vol = strook && [...strook.children].some((deel) => (deel as HTMLElement).offsetHeight > LEEG_PX);
  return vol ? Math.max(BOVEN_PX, strook.offsetTop + strook.offsetHeight + TUSSEN_PX) : BOVEN_PX;
}
