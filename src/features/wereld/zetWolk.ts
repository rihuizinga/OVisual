import type { Wolk } from '@/lib/3d/reizigers';

const RAND_PX = 12;
/** Onder de kop van het scherm. */
const BOVEN_PX = 72;

/** Zet een zin boven iemands hoofd. Rechtstreeks in de pagina, want dit gebeurt elk beeld. */
export function zetWolk(vak: HTMLElement | null, wolk: Wolk | null) {
  if (!vak) return;
  const tekst = wolk?.tekst ?? '';
  if (vak.textContent !== tekst) {
    // Wat je toevallig hoort, onderbreekt een schermlezer niet; wat iemand tegen jou zegt wel.
    vak.setAttribute('aria-live', wolk?.voorJou ? 'polite' : 'off');
    vak.textContent = tekst;
  }
  vak.toggleAttribute('data-buiten', wolk?.buitenBeeld ?? false);
  const ruimte = vak.parentElement;
  if (!wolk || !ruimte) return;
  const [breed, hoog] = [ruimte.clientWidth, ruimte.clientHeight];
  const [eigenBreed, eigenHoog] = [vak.offsetWidth, vak.offsetHeight];
  const midden = wolk.x * breed;
  const links = Math.max(RAND_PX, Math.min(breed - eigenBreed - RAND_PX, midden - eigenBreed / 2));
  const boven = Math.max(BOVEN_PX, wolk.y * hoog - eigenHoog - RAND_PX);
  vak.style.setProperty('translate', `${Math.round(links)}px ${Math.round(boven)}px`);
  const punt = Math.max(RAND_PX * 1.5, Math.min(eigenBreed - RAND_PX * 1.5, midden - links));
  vak.style.setProperty('--punt', `${Math.round(punt)}px`);
}
