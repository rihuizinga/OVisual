import type { Maaksel, Verf } from '../maaksel';
import { dakhoogte } from '../maten';
import { BLAD } from './meubels';
import {
  boog, gatBoven, KEGEL_ONDER, KEGEL_TOP, kegelstraal, naarPlan, plek, RINGEN, rond, sector, TRAPDELEN, treden, VLUCHTEN, WAND_M,
  type Vlucht,
} from './plan';
import { blok, boogwand, hek, op, ring, ringstuk, rondHek, type Gat } from './vormen';

export const STAAL: Verf = { kleur: '#9ba6ab', soort: 'staal' };
export const LEUNING: Verf = { kleur: '#c79a4e', gloed: 0.3 };
export const BETON: Verf = { kleur: '#c6c3b9', soort: 'beton' };
const WARM: Verf = { kleur: '#d2c4ac', soort: 'beton' };
const PLANKEN: Verf = { kleur: '#9c613e', soort: 'planken', gloed: 0.34 };
const TREDE: Verf = { kleur: '#c3bcae', gloed: 0.3 };
const TAFEL: Verf = { kleur: '#dfc49b', soort: 'eiken' };

const gatVan = (nr: number): Gat => ({ hoek: gatBoven(nr), straal: VLUCHTEN[nr]!.straal });
const MIDDEN = plek(0, 0);

/** De betonnen buitenkant die in de hal hangt, tot aan het gras. */
function schil(maak: Maaksel) {
  const delen = 48;
  for (let i = 0; i < delen; i++) {
    const [van, tot] = [(i * 360) / delen, ((i + 1) * 360) / delen];
    const top = (graden: number) => dakhoogte(rond(graden, 11.4));
    const punt = (graden: number, y: number) => op(rond(graden, kegelstraal(y) + 0.05), y);
    maak.vlak([punt(tot, KEGEL_ONDER), punt(van, KEGEL_ONDER), punt(van, top(van)), punt(tot, top(tot))],
      { kleur: '#dce3eb', soort: 'kegelhuid' });
  }
  maak.kegel(MIDDEN, [KEGEL_ONDER, kegelstraal(KEGEL_ONDER) - WAND_M], [KEGEL_TOP, kegelstraal(KEGEL_TOP) - WAND_M], 48, WARM);
}

/** Boven in de kegel ligt een rond glazen dak. */
function glasdak(maak: Maaksel) {
  const r = kegelstraal(KEGEL_TOP) - WAND_M;
  ringstuk(maak, KEGEL_TOP, [0, 360], [0.01, r], { kleur: '#dcebf4', soort: 'daklicht' });
  for (let i = -5; i <= 5; i++) {
    const half = Math.sqrt(Math.max(0, r * r - (i * 1.2) ** 2));
    maak.staaf(op(plek(i * 1.2, -half), KEGEL_TOP - 0.1), op(plek(i * 1.2, half), KEGEL_TOP - 0.1), 0.1, STAAL);
    maak.staaf(op(plek(-half, i * 1.2), KEGEL_TOP - 0.1), op(plek(half, i * 1.2), KEGEL_TOP - 0.1), 0.1, STAAL);
  }
}

function vloer(maak: Maaksel, nr: number) {
  const { y, onder, gat, tapijt } = RINGEN[nr]!;
  const trapgat = gatVan(nr);
  ring(maak, y, [gat, kegelstraal(y) - WAND_M], trapgat, { kleur: tapijt, soort: 'tapijt', gloed: 0.42 });
  ring(maak, onder, [gat, kegelstraal(onder) + (nr ? -WAND_M : 0.05)], trapgat, PLANKEN);
  maak.kegel(MIDDEN, [onder - 0.1, gat], [y + 0.03, gat], 40, BETON);
  const [van, tot] = trapgat.hoek;
  for (const r of trapgat.straal) boogwand(maak, [van, tot], r, [onder, y], BETON);
  maak.muur(rond(van, trapgat.straal[0]), rond(van, trapgat.straal[1]), [onder, y], BETON);
  // Hekken om het ronde gat en aan drie kanten om het trapgat.
  rondHek(maak, [0, 360], gat + 0.05, y, STAAL, STAAL);
  rondHek(maak, [van, tot], trapgat.straal[0] - 0.05, y, LEUNING, STAAL);
  rondHek(maak, [van, tot], trapgat.straal[1] + 0.05, y, LEUNING, STAAL);
  hek(maak, boog(van, van, 1, 1).map((_, i) => rond(van, trapgat.straal[i]!)), () => y, LEUNING, STAAL);
}

/** Lange ronde tafel, en acht ranke kolommen tot het volgende plafond. */
function werkplek(maak: Maaksel, nr: number) {
  const { y, gat, stoelen } = RINGEN[nr]!;
  const boven = RINGEN[nr + 1]?.onder;
  if (stoelen) {
    const [r0, r1] = [gat + BLAD.van, gat + BLAD.tot];
    ringstuk(maak, y + BLAD.hoog, [0, 360], [r0, r1], TAFEL);
    boogwand(maak, [0, 360], r1, [y + BLAD.hoog - 0.05, y + BLAD.hoog], TAFEL);
    boogwand(maak, [0, 360], r0 + 0.1, [y + 0.3, y + BLAD.hoog - 0.03], STAAL);
  }
  if (boven) for (let i = 0; i < 8; i++) maak.kegel(rond(i * 45 + 11, gat + 0.95), [y, 0.08], [boven, 0.08], 8, STAAL);
}

/** De bovenste leeszaal onder het glas. Hanglampen en boeken tussen de werkplekken. */
function leeszaal(maak: Maaksel) {
  const { y, gat, stoelen } = RINGEN[RINGEN.length - 1]!;
  const blad = y + BLAD.hoog;
  const brons: Verf = { kleur: '#735334', soort: 'staal' };
  const papier: Verf = { kleur: '#ede2c9' };
  for (let i = 0; i < stoelen; i++) {
    const graden = 360 * i / stoelen;
    const p = rond(graden, gat + 0.55);
    if (i % 2 === 0) {
      const h = y + 2.25;
      maak.staaf(op(p, h + 0.2), op(p, KEGEL_TOP), 0.018, brons);
      maak.kegel(p, [h, 0.26], [h + 0.22, 0.06], 16, brons);
      maak.kegel(p, [h, 0.25], [h + 0.025, 0], 16, { kleur: '#ffe2ac', soort: 'lichtband' });
    } else {
      const draai = graden * Math.PI / 180 + 0.16;
      const kaft = { kleur: i % 3 ? '#285465' : '#9a4034' };
      blok(maak, naarPlan(p), [0.16, 0.11], [blad, blad + 0.04], papier, papier, draai);
      blok(maak, naarPlan(p), [0.166, 0.115], [blad + 0.04, blad + 0.048], kaft, kaft, draai);
    }
  }
}

/** Gebogen trap met losse treden tussen twee stalen balken. */
function trap(maak: Maaksel, vlucht: Vlucht) {
  const [[y0, y1], [van, tot], [r0, r1], aantal] = [vlucht.hoog, vlucht.hoek, vlucht.straal, treden(vlucht)];
  const stap = (tot - van) / aantal;
  for (let i = 0; i < aantal; i++) {
    const [y, a, b] = [y0 + ((i + 1) * (y1 - y0)) / aantal, van + i * stap, van + (i + 1.15) * stap];
    const blad = sector(a, b, [r0, r1], 1);
    maak.dek(blad, () => y, TREDE);
    maak.dek(blad, () => y - 0.06, TREDE);
    maak.muur(rond(a, r0), rond(a, r1), [y - 0.06, y], TREDE);
  }
  const delen = TRAPDELEN;
  const hoogte = (i: number) => y0 + ((y1 - y0) * i) / delen;
  for (const r of [r0, r1]) {
    const lijn = boog(van, tot, r, delen);
    lijn.slice(1).forEach((p, i) => maak.staaf(op(lijn[i]!, hoogte(i) - 0.1), op(p, hoogte(i + 1) - 0.1), 0.22,
      { kleur: '#5d666e', gloed: 0.3 }));
    hek(maak, lijn, hoogte, LEUNING, STAAL);
  }
}

export function bouwKegelbinnen(maak: Maaksel) {
  schil(maak);
  glasdak(maak);
  leeszaal(maak);
  RINGEN.forEach((_, nr) => {
    vloer(maak, nr);
    werkplek(maak, nr);
  });
  for (const vlucht of VLUCHTEN) trap(maak, vlucht);
}
