import type { Dingplekken } from '@/lib/3d/wereld/gebruik/aanwijzer';
import { LOOPDEEL } from '@/lib/3d/wereld/bediening';

const [RAND_PX, BOVEN_PX, LOS_PX] = [12, 72, 22];
/** Waar de knoppen staan als het ding zelf net niet in beeld is. */
const BUITEN = { x: 0.5, y: 0.4 };

const schuif = (vak: HTMLElement, x: number, y: number) => vak.style.setProperty('translate', `${Math.round(x)}px ${Math.round(y)}px`);

/** Knoppen bij het ding zelf, maar nooit in het deel waar je duim stuurt. Een steeltje wijst naar het ding. */
function zetKaart(kaart: HTMLElement, plek: Dingplekken['ding'], breed: number, hoog: number) {
  const { x, y } = plek ?? BUITEN;
  const [eigenBreed, eigenHoog] = [kaart.offsetWidth, kaart.offsetHeight];
  const [puntX, puntY] = [x * breed, y * hoog];
  const links = Math.max(RAND_PX, Math.min(breed - eigenBreed - RAND_PX, puntX - eigenBreed / 2));
  const laagst = LOOPDEEL * hoog - eigenHoog - RAND_PX;
  const boven = Math.max(BOVEN_PX, Math.min(laagst, puntY - eigenHoog - LOS_PX));
  schuif(kaart, links, boven);
  const steel = plek ? Math.max(0, puntY - boven - eigenHoog) : 0;
  kaart.style.setProperty('--steel', `${Math.round(steel)}px`);
  kaart.style.setProperty('--punt', `${Math.round(Math.max(RAND_PX, Math.min(eigenBreed - RAND_PX, puntX - links)))}px`);
  kaart.toggleAttribute('data-op-plek', true);
}

/** Laat knoppen en stippen meebewegen met de dingen in de wereld. Rechtstreeks in de pagina, want dit gebeurt elk beeld. */
export function zetPlekken(vak: HTMLElement | null, { ding, rondom }: Dingplekken) {
  const ruimte = vak?.parentElement;
  if (!vak || !ruimte) return;
  const [breed, hoog] = [ruimte.clientWidth, ruimte.clientHeight];
  const kaart = vak.querySelector<HTMLElement>('[data-kaart]');
  if (kaart) zetKaart(kaart, ding, breed, hoog);
  vak.querySelectorAll<HTMLElement>('[data-stip]').forEach((stip, i) => {
    const plek = rondom[i];
    stip.hidden = !plek;
    if (plek) schuif(stip, plek.x * breed, plek.y * hoog);
  });
}
