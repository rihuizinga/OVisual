import { DAKKLEUREN, GEVELKLEUREN, type Gevelsoort, type Keuze } from './kleuren';
import { kiesDeur, kiesRaamvorm, kiesTop } from '../gevel/tijdvak';
import { kies, toeval } from './toeval';
import type { Kleur, Kozijn, Materiaal, Pandgegevens, Pandkenmerk, Pandstijl, Plint, Raam } from '../typen';

const HOOGBOUW_M = 26;
const KANTOOR_M2 = 900;

/** Schat waar een gebouw voor is, uit maat en bouwjaar. */
export function kiesGevelsoort({ bouwjaar, hoogte, goot, grondvlak }: Pandgegevens): Gevelsoort {
  if (hoogte < 4 && grondvlak < 45) return 'schuur';
  if (hoogte < 9 && grondvlak > 700 && bouwjaar > 1945) return 'loods';
  if (bouwjaar < 1860) return 'binnenstad';
  if (bouwjaar < 1919) return 'statig';
  if (bouwjaar < 1946) return 'jarenDertig';
  if (hoogte > HOOGBOUW_M && bouwjaar >= 1988 && grondvlak > 500) return 'glas';
  if (grondvlak > KANTOOR_M2) return bouwjaar > 2005 && hoogte > 14 ? 'glas' : 'kantoor';
  if (goot > 10.5) return bouwjaar < 1990 ? 'flat' : 'nieuwbouw';
  if (bouwjaar < 1972) return 'naoorlogs';
  return bouwjaar < 2001 ? 'rijtjes' : 'nieuwbouw';
}

const RAMEN: Record<Gevelsoort, Raam> = {
  binnenstad: 'grachtenpand', statig: 'statig', jarenDertig: 'jarenDertig', naoorlogs: 'naoorlogs', rijtjes: 'rijtjeshuis',
  nieuwbouw: 'nieuwbouw', flat: 'flat', kantoor: 'stroken', glas: 'glasgevel', loods: 'loods', schuur: 'geen',
};

function kiesRaam(soort: Gevelsoort, { bouwjaar, hoogte, grondvlak }: Pandgegevens, getal: number): Raam {
  if (bouwjaar < 1945 && hoogte > 25 && grondvlak < 2500) return 'kerk';
  if (soort === 'kantoor') return getal < 0.5 ? 'kantoor' : 'stroken';
  if (soort === 'glas') return getal < 0.35 ? 'kantoor' : 'glasgevel';
  return RAMEN[soort];
}

function kiesPlint(soort: Gevelsoort, { grondvlak, goot, bouwjaar }: Pandgegevens, getal: number): Plint {
  if (soort === 'schuur') return 'garage';
  if (soort === 'loods') return 'garage';
  if (soort === 'kantoor' || soort === 'glas') return 'kantoor';
  if (soort === 'flat') return getal < 0.35 ? 'winkel' : 'kantoor';
  if (grondvlak > 450) return 'muur';
  // In oude straten met hoge panden zit vaak een winkel beneden.
  const winkelkans = bouwjaar < 1919 && goot > 7.5 ? 0.4 : bouwjaar < 1946 && goot > 8 ? 0.2 : 0;
  return getal < winkelkans ? 'winkel' : 'voordeur';
}

/** Dakmateriaal zonder foto: wat er in die tijd meestal op lag. */
function schatSchuindak({ bouwjaar, hoogte, grondvlak }: Pandgegevens, getal: number): Materiaal {
  if (bouwjaar < 1945 && hoogte > 25) return 'lei';
  if (bouwjaar > 1950 && grondvlak > 700) return 'trapdak';
  if (bouwjaar < 1960) return getal < 0.62 ? 'dakpan' : getal < 0.92 ? 'vlakkepan' : 'lei';
  return getal < 0.4 ? 'dakpan' : 'vlakkepan';
}

function schatPlatdak({ bouwjaar, grondvlak, hoogte }: Pandgegevens, getal: number): Materiaal {
  if (bouwjaar > 1995 && grondvlak > 400) return getal < 0.45 ? 'lichtdak' : getal < 0.6 ? 'sedum' : 'grind';
  return grondvlak > 150 && hoogte > 6 ? (getal < 0.6 ? 'grind' : 'bitumen') : 'bitumen';
}

export const uitHex = (hex: string): Kleur => {
  const getal = Number.parseInt(hex.slice(1), 16);
  return [getal >> 16, (getal >> 8) & 255, getal & 255];
};

const schommel = (kleur: Kleur, getal: number, maat: number): Kleur => {
  const deel = 1 + (getal - 0.5) * maat;
  return [kleur[0] * deel, kleur[1] * deel, kleur[2] * deel];
};

const metWinkel = (gok: Plint, winkel: boolean | undefined): Plint =>
  (winkel ? 'winkel' : winkel === false && gok === 'winkel' ? 'voordeur' : gok);

/** Vult een schatting aan met wat we wel weten. */
export function metKenmerk(stijl: Pandstijl, kenmerk: Pandkenmerk | undefined): Pandstijl {
  if (!kenmerk) return stijl;
  const { muur, dak, muurmateriaal, dakmateriaal, raam, kozijn, plint, winkel, raamvorm, deur, top, banden, herkomst } = kenmerk;
  const dakkleur = dak ? uitHex(dak) : dakmateriaal && DAKKLEUREN[dakmateriaal];
  return {
    ...stijl,
    muur: muur ? uitHex(muur) : stijl.muur,
    muurmateriaal: muurmateriaal ?? stijl.muurmateriaal,
    // De ramen van een flat hebben geschatte balkons. Weten we waar de echte zitten, dan vervallen die.
    raam: kenmerk.uitstekend && (raam ?? stijl.raam) === 'flat' ? 'naoorlogs' : raam ?? stijl.raam,
    raamBekend: raam !== undefined,
    kozijn: kozijn ?? stijl.kozijn,
    plint: plint ?? metWinkel(stijl.plint, winkel),
    raamvorm: raamvorm ?? stijl.raamvorm,
    deur: deur ?? stijl.deur,
    top: top ?? stijl.top,
    zaad: banden === undefined ? stijl.zaad : banden ? 60 : 180,
    schuindak: dakkleur ?? stijl.schuindak,
    platdak: dakkleur ?? stijl.platdak,
    schuinmateriaal: dakmateriaal ?? stijl.schuinmateriaal,
    platmateriaal: dakmateriaal ?? stijl.platmateriaal,
    herkomst: { muur: muur ? herkomst : stijl.herkomst.muur, dak: dak ? herkomst : stijl.herkomst.dak },
  };
}

/**
 * Van de meeste gebouwen is de gevel nergens vastgelegd: dit is een schatting, aangevuld met wat bekend is. Weten we het materiaal
 * van de muur, dan kiezen we een kleur die daarbij hoort.
 */
export function kiesPandstijl(pand: Pandgegevens, rij: string, materiaal?: Materiaal): Pandstijl {
  const soort = kiesGevelsoort(pand);
  const getal = (beurt: number) => toeval(rij, beurt);
  const keuzes: readonly Keuze[] = GEVELKLEUREN[soort];
  const passend = keuzes.filter(([, gevel]) => gevel.materiaal === materiaal);
  const gevel = kies(passend.length > 0 ? passend : keuzes, getal(1));
  const kozijnen: readonly Kozijn[] = gevel.kozijnen;
  const [schuin, plat] = [schatSchuindak(pand, getal(5)), pand.glasdak ? 'glasdak' : schatPlatdak(pand, getal(6))] as const;
  const schuinmateriaal = pand.glasdak ? 'glasdak' : schuin;
  return {
    muur: schommel(gevel.kleur, getal(2), 0.2),
    muurmateriaal: gevel.materiaal,
    raam: kiesRaam(soort, pand, getal(3)),
    kozijn: kozijnen[Math.floor(getal(4) * kozijnen.length)]!,
    plint: kiesPlint(soort, pand, toeval(pand.bag, 7)),
    raamvorm: kiesRaamvorm(pand),
    deur: kiesDeur(pand.bag, 1),
    top: kiesTop(pand),
    zaad: Math.floor(getal(8) * 256),
    schuindak: DAKKLEUREN[schuinmateriaal]!,
    schuinmateriaal,
    platdak: DAKKLEUREN[plat]!,
    platmateriaal: plat,
    herkomst: { muur: 'geschat', dak: 'geschat' },
  };
}
