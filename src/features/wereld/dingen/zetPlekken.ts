import type { Dingplekken } from '@/lib/3d/wereld/gebruik/aanwijzer';
import { LOOPDEEL } from '@/lib/3d/wereld/bediening';
import { BOVEN_PX, onderBerichten, onderKaartje } from './strook';
import { hoofdvak, kiesKant, lijfvak, linksNaast, type Kant, type Vak } from './naastJou';

const [RAND_PX, LOS_PX, TUSSEN_PX] = [12, 22, 10];
/** Zit je, dan stuur je niet: 'Sta op' mag lager hangen, onder het raam. Tot dit deel van de hoogte. */
const ZITDEEL = 0.92;
/** Spreekt iemand je aan of sta je bij een kraam, dan hangen de knoppen iets lager, onder het gezicht. */
const LAAGDEEL = 0.75;
/** Waar 'Sta op' staat als je stoel niet in beeld is, en de knop waar het toetsenbord nu op staat. */
const BUITEN = { x: 0.5, y: 0.4 };
const BUITEN_ZITTEND = { x: 0.5, y: 0.95 };

const schuif = (vak: HTMLElement, x: number, y: number) => vak.style.setProperty('translate', `${Math.round(x)}px ${Math.round(y)}px`);

interface Ruimte {
  /** Het hele scherm, om het kaartje linksboven te vinden. */
  scherm: HTMLElement;
  hoog: number;
  /** Hier moeten de knoppen onder blijven, en zoveel moet er onder ze vrij blijven. */
  boven: number;
  onder?: number;
  /** Je hoofd en schouders; daar komen de knoppen naast. */
  jij: Vak | null;
}

/**
 * Een knop zweeft alleen bij iets dat je ziet, behalve als je hem nodig hebt om verder te kunnen, of als je er met het toetsenbord
 * op staat. Na een tik houdt een knop ook de aandacht, maar dan zou er "Praat" staan bij iemand die je niet ziet.
 */
const magZweven = (kaart: HTMLElement) => kaart.hasAttribute('data-altijd') || kaart.querySelector(':focus-visible') !== null;

/** Schuift de knoppen naast je hoofd, als ze er anders voor staan. */
function langsJou(kaart: HTMLElement, jij: Vak | null, puntX: number, breed: number, [links, boven, onder]: [number, number, number]) {
  const smalst = kaart.hasAttribute('data-altijd') ? kaart.offsetWidth : undefined;
  const vorige = (kaart.dataset.kant as Kant) ?? null;
  const keuze = jij && boven < jij.onder && onder > jij.boven ? kiesKant(jij, puntX, breed, { vorige, smalst }) : null;
  if (!jij || !keuze) {
    kaart.style.removeProperty('--breedst');
    delete kaart.dataset.kant;
    return links;
  }
  kaart.dataset.kant = keuze.kant;
  kaart.style.setProperty('--breedst', `${keuze.ruimte}px`);
  return linksNaast(jij, keuze.kant, links, Math.min(kaart.offsetWidth, keuze.ruimte));
}

/** Knoppen bij het ding zelf; loop je, dan nooit waar je duim stuurt. Een steeltje wijst naar het ding. Geeft de onderkant. */
function zetKaart(kaart: HTMLElement, plek: Dingplekken['ding'], breed: number, ruimte: Ruimte) {
  const { hoog, boven: hoogst, onder = 0 } = ruimte;
  const opBank = kaart.hasAttribute('data-altijd') && ruimte.jij;
  const jij = opBank ? lijfvak(opBank) : ruimte.jij;
  const toon = plek !== null || magZweven(kaart);
  kaart.toggleAttribute('data-op-plek', toon);
  if (!toon) return 0;
  const { x, y } = plek ?? (kaart.hasAttribute('data-altijd') ? BUITEN_ZITTEND : BUITEN);
  const [eigenBreed, eigenHoog] = [kaart.offsetWidth, kaart.offsetHeight];
  const [puntX, puntY] = [x * breed, y * hoog];
  const deel = kaart.hasAttribute('data-altijd') ? ZITDEEL : kaart.hasAttribute('data-laag') ? LAAGDEEL : LOOPDEEL;
  const laagst = deel * hoog - eigenHoog - RAND_PX - onder;
  const wens = Math.max(hoogst, Math.min(laagst, opBank ? opBank.onder : puntY - eigenHoog - LOS_PX));
  const midden = Math.max(RAND_PX, Math.min(breed - eigenBreed - RAND_PX, puntX - eigenBreed / 2));
  const links = langsJou(kaart, jij, puntX, breed, [midden, wens, wens + eigenHoog]);
  const boven = onderKaartje(ruimte.scherm, links, wens);
  schuif(kaart, links, boven);
  const steel = plek && !kaart.hasAttribute('data-altijd') ? Math.max(0, puntY - boven - eigenHoog) : 0;
  kaart.style.setProperty('--steel', `${Math.round(steel)}px`);
  kaart.style.setProperty('--punt', `${Math.round(Math.max(RAND_PX, Math.min(eigenBreed - RAND_PX, puntX - links)))}px`);
  return boven + eigenHoog;
}

/** Laat knoppen en stippen meebewegen met de dingen in de wereld. Rechtstreeks in de pagina, want dit gebeurt elk beeld. */
export function zetPlekken(vak: HTMLElement | null, { ding, erbij, rondom, ik }: Dingplekken) {
  const ruimte = vak?.parentElement;
  if (!vak || !ruimte) return;
  // Het beeld loopt soms door achter de balk van de browser en is dan hoger dan het scherm.
  const { clientWidth: breed, clientHeight: hoog } = ruimte.querySelector('canvas') ?? ruimte;
  const jij = hoofdvak(ik, breed, hoog);
  const [kaart, tweede] = vak.querySelectorAll<HTMLElement>('[data-kaart]');
  const boven = kaart ? onderBerichten(ruimte) : BOVEN_PX;
  // Zit je naast iemand, dan is er ook een knop om op te staan. Die hangt eronder, zodat ze elkaar nooit bedekken.
  const onder = tweede ? tweede.offsetHeight + TUSSEN_PX : 0;
  const laagste = kaart ? zetKaart(kaart, ding, breed, { scherm: ruimte, hoog, boven, onder, jij }) : 0;
  if (tweede) zetKaart(tweede, erbij ?? null, breed, { scherm: ruimte, hoog, boven: laagste ? laagste + TUSSEN_PX : boven, jij });
  vak.querySelectorAll<HTMLElement>('[data-stip]').forEach((stip, i) => {
    const plek = rondom[i];
    stip.hidden = !plek;
    if (plek) schuif(stip, plek.x * breed, plek.y * hoog);
  });
}
