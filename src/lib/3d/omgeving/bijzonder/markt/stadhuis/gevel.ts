import { DEUR, LIJSTSTEEN, PILASTERSTEEN, STEEN_BOVEN, STEEN_ONDER } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import { kroonlijst, profiel } from '../vorm/profiel';
import type { Gat, Verf } from '../vorm/typen';
import { opMuur, blok, boog, opPlek, plaat, rechthoek, wand } from '../vorm/vormen';
import { BIJPILASTER, DEUREN, DIEP, GOOT, HALF, LIJSTEN, PILASTER_M, PILASTERS, RAMEN } from './maten';
import { bouwRaam, raamgat, type Raam } from './raam';

const [ONDERLIJST, BOVENLIJST] = LIJSTEN;
/** Zo ver steken de lijsten uit; aan de voorkant lopen ze om de hoek door. */
const UIT = 0.62;
const VLOER = ONDERLIJST.y + ONDERLIJST.hoog;
const beide = (rij: readonly number[]) => rij.flatMap((x) => [x, -x]);

const VOORRAMEN: readonly Raam[] = RAMEN.flatMap((raam) => [raam, { ...raam, x: -raam.x }]);
const ZIJRAMEN: readonly Raam[] = [-10.2, -6.9, -3.6, 3.6, 6.9, 10.2].map((x) => ({ x, breed: 1.4, luik: 0.7 }));

/** Muur in twee lagen van dezelfde lichte steen. */
function muur(m: Metselaar, half: number, ramen: readonly Raam[], deuren: readonly Gat[]) {
  const laag = (nr: number, van: number, tot: number, verf: Verf) => {
    const gaten = [...ramen.map((raam) => raamgat(raam, nr)), ...deuren.slice(nr, nr + 1)];
    wand(m, rechthoek(0, van, half * 2, tot - van), gaten, verf);
  };
  laag(0, 0, 4.98, STEEN_ONDER);
  laag(1, 4.98, GOOT, STEEN_BOVEN);
}

export function bouwVoorgevel(m: Metselaar) {
  const deuren = DEUREN.map(({ y, breed, hoog, diep }): Gat => ({ omtrek: boog(0, y, breed, hoog, false), diep, vulling: DEUR }));
  muur(m, HALF, VOORRAMEN, deuren);
}

/** Ramen en rode luiken van één bouwlaag aan de voorkant. */
export function bouwVoorramen(m: Metselaar, laag: number, fijn: boolean) {
  for (const raam of VOORRAMEN) bouwRaam(m, raam, laag, fijn);
}

/** Onder: dikke blokken met diepe voegen, om en om verder naar voren. */
function rustiek(m: Metselaar, x: number, half: number, fijn: boolean) {
  const [van, tot] = [1.05, ONDERLIJST.y];
  blok(m, [x - half + 0.08, van, 0], [x + half - 0.08, tot, fijn ? 0.26 : 0.46], STEEN_ONDER);
  if (!fijn) return;
  m.laag('ver', () => opMuur(m, [x - half + 0.04, van, 0], [x + half - 0.04, tot, 0.5], STEEN_ONDER));
  const aantal = 9;
  const stap = (tot - van) / aantal;
  m.laag('klein', () => {
  for (let i = 0; i < aantal; i++) {
    const [smal, uit] = i % 2 ? [half - 0.08, 0.44] : [half, 0.58];
    blok(m, [x - smal, van + i * stap + 0.035, 0], [x + smal, van + (i + 1) * stap - 0.035, uit], STEEN_ONDER);
  }
  });
}

/** Boven: gegroefde pilaster met een voet en een kapiteel. */
function gegroefd(m: Metselaar, x: number, half: number, fijn: boolean) {
  const [van, tot] = [VLOER, BOVENLIJST.y];
  blok(m, [x - half * 0.86, van, 0], [x + half * 0.86, tot, fijn ? 0.28 : 0.34], PILASTERSTEEN);
  if (!fijn) return;
  const groeven = 4;
  m.laag('klein', () => {
  for (let i = 0; i < groeven; i++) {
    const midden = x + ((i + 0.5) / groeven - 0.5) * half * 1.72;
    blok(m, [midden - half * 0.13, van + 0.4, 0.28], [midden + half * 0.13, tot - 0.6, 0.37], PILASTERSTEEN);
  }
  });
  for (const [onder, boven, uit] of [[van, van + 0.3, 0.46], [tot - 0.5, tot - 0.18, 0.44], [tot - 0.18, tot, 0.5]] as const) {
    blok(m, [x - half, onder, 0], [x + half, boven, uit], PILASTERSTEEN);
  }
  // Twee opgerolde hoeken van het kapiteel.
  for (const kant of [-1, 1]) {
    const rol = Array.from({ length: 8 }, (_, i) => {
      const h = ((i + 0.5) / 8) * 2 * Math.PI;
      return [x + kant * half * 0.82 + Math.cos(h) * 0.17, tot - 0.36 + Math.sin(h) * 0.17] as const;
    });
    plaat(m, rol, 0.3, 0.54, PILASTERSTEEN);
  }
}

/** Zware lijst die om elke pilaster heen springt en ver genoeg uitsteekt voor een echte schaduw. */
function lijst(m: Metselaar, y: number, hoog: number, half: number, pilasters: readonly { x: number; breed: number }[]) {
  profiel(m, kroonlijst(y, hoog, UIT), -half, half, LIJSTSTEEN);
  for (const { x, breed } of pilasters) profiel(m, kroonlijst(y, hoog + 0.03, 0.98), x - breed, x + breed, LIJSTSTEEN);
}

/** Pilasters, plint, en doorlopende lijsten. */
export function bouwOrde(m: Metselaar, fijn: boolean) {
  const zuilen = [...beide(PILASTERS).map((x) => ({ x, half: PILASTER_M / 2 })), ...beide([BIJPILASTER]).map((x) => ({ x, half: 0.27 }))];
  for (const { x, half } of zuilen) {
    blok(m, [x - half - 0.1, 0, 0], [x + half + 0.1, 1.05, 0.68], STEEN_ONDER);
    rustiek(m, x, half, fijn);
    gegroefd(m, x, half, fijn);
  }
  for (const { y, hoog } of LIJSTEN) lijst(m, y, hoog, HALF + UIT, zuilen.map(({ x, half }) => ({ x, breed: half + 0.12 })));
  blok(m, [-HALF, 0, 0], [-0.85, 0.95, 0.18], STEEN_ONDER);
  blok(m, [0.85, 0, 0], [HALF, 0.95, 0.18], STEEN_ONDER);
}

/** Zijgevel: eenvoudiger, met dezelfde rode luiken. `rechts` is de kant van de Voldersgracht. */
export function bouwZijgevel(m: Metselaar, rechts: boolean, fijn: boolean) {
  const kant = rechts ? 1 : -1;
  m.in(opPlek(kant * HALF, 0, -DIEP / 2, kant * 90), () => {
    muur(m, DIEP / 2, ZIJRAMEN, []);
    for (const raam of ZIJRAMEN) for (const laag of [0, 1]) bouwRaam(m, raam, laag, fijn, false);
    for (const { y, hoog } of LIJSTEN) lijst(m, y, hoog, DIEP / 2, []);
  });
}
