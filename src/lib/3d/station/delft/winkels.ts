import type { Voorziening } from '@/services/ov/types';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { hangWegwijzer, zetReclame } from '../onderdelen/bewegwijzering';
import { bouwPand, type Pandkeuze } from '../winkels/bouwPand';
import type { Deurwerk } from '../bewegend/deuren';
import { BOOG } from './gemeentepui/plan';
import { legBovenwand, legHalwand, SCHELP_M, WIT_Y } from './halwand';
import { bouwNoordwand, KIOSK, NOORDWAND } from './noordhal/noordwand';
import { bouwDonergang, DONERGAT } from './noordhal/donergang';
import { BOCHT_Y, DONERGANG, GLAS_V, NOORDHAL, NOORDPANDEN } from './noordhal/plan';
import { bouwToilet, DEUR, DEURGAT } from './toilet';
import type { Winkelpand } from '../winkels/pand';
import { maakZaak, type Zaak } from '../winkels/zaak';

const VOOR_V = -20.2;
const { u: NOORD_WAND } = NOORDWAND;
const HOOG = 3.1;

interface Plek {
  past: RegExp;
  pand: Winkelpand;
}

const west = (midden: number, breed: number, diep = 6.6): Winkelpand => ({
  laag: 'boven',
  v: VOOR_V,
  u: midden,
  y: 0,
  graden: 90,
  breed,
  diep,
  hoog: HOOG,
  vloer: 'hal',
});
/** Winkel in de lage noordhal, met losse letters op een witte wand. */
const lagehal = (kant: 'west' | 'oost', [van, tot, diep]: readonly [number, number, number]): Winkelpand => ({
  laag: 'boven',
  v: NOORDHAL[kant],
  u: (van + tot) / 2,
  y: 0,
  graden: kant === 'west' ? 90 : 270,
  breed: tot - van,
  diep,
  hoog: 2.85,
  vloer: 'gang-noord',
  letterwand: BOCHT_Y,
});
/** In de noordwand, met zijn bord op de witte wand erboven. */
const KIOSKPAND: Winkelpand = {
  laag: 'boven',
  v: KIOSK.v,
  u: NOORD_WAND,
  y: 0,
  graden: 180,
  breed: KIOSK.breed,
  diep: KIOSK.diep,
  hoog: 2.85,
  vloer: 'hal',
  letterwand: WIT_Y,
  pui: 'schuifdeuren',
  letters: -1.2,
};

const DONER = NOORDPANDEN.doner;
/** The Döner Company ligt op de hoek van het eiland: je kunt er ook van en naar de grote hal, naast de Kiosk. */
const DONERPAND: Winkelpand = {
  ...lagehal('oost', DONER),
  zijdeur: { van: DONERGANG.van - NOORDHAL.oost, tot: DONERGANG.tot - NOORDHAL.oost - 0.1, lang: NOORD_WAND - DONER[1] },
};

/**
 * Welke zaak in welk pand zit, volgens foto's van de eigenaar; de precieze maten zijn een schatting. Van GWK Travelex weten we de
 * plek niet, dus die staat er niet.
 * Zie `docs/stations/delft.md`.
 */
const PLEKKEN: readonly Plek[] = [
  { past: /^Kiosk/, pand: KIOSKPAND },
  { past: /Smullers/, pand: { ...west(-23.1, 4.4, 1.5), letterwand: WIT_Y } },
  { past: /Starbucks/, pand: lagehal('west', NOORDPANDEN.starbucks) },
  { past: /AH to go/, pand: lagehal('west', NOORDPANDEN.ah) },
  { past: /D.ner/, pand: DONERPAND },
];
/** Hier zitten toiletten en kluisjes. */
const DIENST = { van: -4.8, tot: 3.6 };

export const PANDEN = PLEKKEN.map(({ pand }) => pand);

/** Openingen in de halvloer die niet bij een winkel horen. */
export const vloergaten = (voorzieningen: readonly Voorziening[]) =>
  [DONERGAT, ...(voorzieningen.some(({ naam }) => /^Toilet/.test(naam)) ? [DEURGAT] : [])];

function kiesZaak(voorzieningen: readonly Voorziening[], past: RegExp): Zaak | null {
  const gevonden = voorzieningen.find(({ naam }) => past.test(naam));
  return gevonden ? maakZaak(gevonden) : null;
}

/** Zaken langs de west- en noordkant van de hal, met mozaïek ertussen en daarboven een gladde witte wand tot in het plafond. */
export function bouwWinkels(
  plaats: Bouwplaats,
  voorzieningen: readonly Voorziening[],
  { deurwerk, ...keuze }: Pandkeuze & { deurwerk: Deurwerk },
) {
  plaats.laag = 'boven';
  for (const { past, pand } of PLEKKEN) {
    const open = bouwPand(plaats, pand, kiesZaak(voorzieningen, past), keuze);
    if (pand === DONERPAND) bouwDonergang(plaats, open, keuze.rolluiken);
  }
  legBovenwand(plaats, [NOORDHAL.engte, NOORD_WAND], [VOOR_V, NOORD_WAND], SCHELP_M);
  legBovenwand(plaats, [GLAS_V, NOORD_WAND], [NOORDHAL.engte, NOORD_WAND], SCHELP_M);
  legBovenwand(plaats, [VOOR_V, NOORD_WAND], [VOOR_V, 15.2]);
  // Waar geen winkel of deur zit, is de wand dicht.
  for (const [van, tot] of [[NOORD_WAND, -25.3], [-20.9, BOOG.u - BOOG.half], [DIENST.tot, 15.2]] as const) {
    legHalwand(plaats, [VOOR_V, tot], [VOOR_V, van]);
    plaats.hindernis(rechthoek(-27, van, VOOR_V, tot), 0, 9);
  }
  bouwNoordwand(plaats);
  [-36.5, -28.5, 7.8].forEach((u, i) => zetReclame(plaats, { laag: 'boven', v: VOOR_V + 0.4, y: 0, u, graden: 90 }, i));
  diensten(plaats, voorzieningen, deurwerk);
}

/** Toiletten, kluisjes, waterkraan en hartstarter; alleen wat volgens NS op dit station is. */
function diensten(plaats: Bouwplaats, voorzieningen: readonly Voorziening[], deurwerk: Deurwerk) {
  const is = (past: RegExp) => voorzieningen.some(({ naam }) => past.test(naam));
  const { van, tot } = DIENST;
  const wc = is(/^Toilet/);
  const wand = (a: number, b: number, onder: number) => legHalwand(plaats, [VOOR_V, b], [VOOR_V, a], onder);
  if (!wc) {
    wand(van, tot, 0);
    plaats.hindernis(rechthoek(-27, van, VOOR_V + 0.05, tot), 0, 9);
  } else {
    wand(van, DEUR.van, 0);
    wand(DEUR.van, DEUR.tot, DEUR.hoog);
    wand(DEUR.tot, tot, 0);
    bouwToilet(plaats, deurwerk, DIENST);
    plaats.plaats('dichtedeur', VOOR_V + 0.06, 0, 1.3, 90);
    const plek = { laag: 'boven', v: VOOR_V + 0.1, y: 2.75, u: 2, graden: 90 } as const;
    hangWegwijzer(plaats, { ...plek, tot: 2.96 }, 2.3, [{ beeld: 'toilet' }, { tekst: 'Toilet' }]);
    plaats.plek({ id: 'toilet', soort: 'toilet', v: VOOR_V + 1.2, u: 2.7, y: 0, graden: 270, vloer: 'hal' });
  }
  if (is(/kluizen/)) {
    plaats.plaats('kluiswand', VOOR_V + 0.32, 0, -2.2, 90);
    const plek = { laag: 'boven', v: VOOR_V + 0.1, y: 2.75, u: -2.2, graden: 90 } as const;
    hangWegwijzer(plaats, { ...plek, tot: 2.96 }, 2.6, [{ beeld: 'kluis' }, { tekst: 'Kluisjes', sub: 'Lockers' }]);
    plaats.plek({ id: 'kluisjes', soort: 'kluis', v: VOOR_V + 1.4, u: -2.2, y: 0, graden: 270, vloer: 'hal' });
  }
  if (is(/^Watertap/)) plaats.plaats('watertap', VOOR_V + 0.16, 0, -0.25, 90);
  if (is(/^AED/)) plaats.plaats('aed', VOOR_V + 0.12, 0, 0.28, 90);
}
