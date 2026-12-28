import type { Wolk } from '@/lib/3d/reizigers';
import { onderBerichten, onderKaartje } from './dingen/strook';

const RAND_PX = 12;

/** Staan daar knoppen? Dan komt de zin eronder, zodat je allebei kunt lezen en gebruiken. */
function naastKnoppen(ruimte: HTMLElement, boven: number, hoog: number): number {
  const top = ruimte.getBoundingClientRect().top;
  const kaarten = [...ruimte.querySelectorAll('[data-kaart]')].map((kaart) => kaart.getBoundingClientRect());
  const raakt = kaarten.some((kaart) => boven < kaart.bottom - top + RAND_PX && boven + hoog + RAND_PX > kaart.top - top);
  return raakt ? Math.max(...kaarten.map(({ bottom }) => bottom - top)) + RAND_PX : boven;
}

/** Zet een zin boven iemands hoofd. Rechtstreeks in de pagina, want dit gebeurt elk beeld. */
export function zetWolk(vak: HTMLElement | null, wolk: Wolk | null) {
  if (!vak) return;
  const tekst = wolk?.tekst ?? '';
  if (vak.textContent !== tekst) {
    // Wat je toevallig hoort, onderbreekt een schermlezer niet; wat iemand tegen jou zegt wel.
    vak.setAttribute('aria-live', wolk?.voorJou ? 'polite' : 'off');
    vak.textContent = tekst;
  }
  const ruimte = vak.parentElement;
  if (!wolk || !ruimte) return;
  // Het beeld loopt soms door achter de balk van de browser en is dan hoger dan het scherm.
  const { clientWidth: breed, clientHeight: hoog } = ruimte.querySelector('canvas') ?? ruimte;
  const [eigenBreed, eigenHoog] = [vak.offsetWidth, vak.offsetHeight];
  const midden = wolk.x * breed;
  const links = Math.max(RAND_PX, Math.min(breed - eigenBreed - RAND_PX, midden - eigenBreed / 2));
  const wens = onderKaartje(ruimte, links, Math.max(onderBerichten(ruimte), wolk.y * hoog - eigenHoog - RAND_PX));
  const boven = wolk.voorJou ? naastKnoppen(ruimte, wens, eigenHoog) : wens;
  vak.toggleAttribute('data-buiten', (wolk.buitenBeeld ?? false) || boven !== wens);
  vak.style.setProperty('translate', `${Math.round(links)}px ${Math.round(boven)}px`);
  const punt = Math.max(RAND_PX * 1.5, Math.min(eigenBreed - RAND_PX * 1.5, midden - links));
  vak.style.setProperty('--punt', `${Math.round(punt)}px`);
}
