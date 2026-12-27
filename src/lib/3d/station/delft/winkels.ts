import type { Voorziening } from '@/services/ov/types';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { hangWegwijzer, zetReclame } from '../onderdelen/bewegwijzering';
import { bouwPand, type Pandkeuze } from '../winkels/bouwPand';
import type { Deurwerk } from '../bewegend/deuren';
import { legBovenwand, legHalwand } from './halwand';
import { BOCHT_Y, NOORDHAL, NOORDPANDEN } from './noordhal/plan';
import { bouwToilet, DEUR, DEURGAT } from './toilet';
import type { Winkelpand } from '../winkels/pand';
import { maakZaak, type Zaak } from '../winkels/zaak';

const VOOR_V = -20.2;
const NOORD_WAND = NOORDHAL.zuid;
/** Hier komt de noordwand bij de schuine glasgevel. */
const OOST_V = 17.2;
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
const noord = (midden: number, breed: number): Winkelpand => ({
  laag: 'boven',
  v: midden,
  u: NOORD_WAND,
  y: 0,
  graden: 180,
  breed,
  diep: 6,
  hoog: HOOG,
  vloer: 'hal',
});

/**
 * Welke zaak in welk pand zit. De drie in de noordhal volgen een foto van de eigenaar, de rest de huisnummers en de plekken van NS;
 * de precieze puien zijn een schatting.
 * Zie `docs/stations/delft.md`.
 */
const PLEKKEN: readonly Plek[] = [
  { past: /^Kiosk/, pand: west(-17.05, 7.7) },
  { past: /Smullers/, pand: west(-23.1, 4.4, 1.5) },
  { past: /GWK/, pand: noord(2.25, 7.3) },
  { past: /Starbucks/, pand: lagehal('west', NOORDPANDEN.starbucks) },
  { past: /AH to go/, pand: lagehal('west', NOORDPANDEN.ah) },
  { past: /D.ner/, pand: lagehal('oost', NOORDPANDEN.grill) },
];
/** Hier zitten toiletten en kluisjes. */
const DIENST = { van: -4.8, tot: 3.6 };

export const PANDEN = PLEKKEN.map(({ pand }) => pand);

/** Openingen in de halvloer die niet bij een winkel horen. */
export const vloergaten = (voorzieningen: readonly Voorziening[]) =>
  (voorzieningen.some(({ naam }) => /^Toilet/.test(naam)) ? [DEURGAT] : []);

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
  for (const { past, pand } of PLEKKEN) bouwPand(plaats, pand, kiesZaak(voorzieningen, past), keuze);
  legBovenwand(plaats, [NOORDHAL.engte, NOORD_WAND], [VOOR_V, NOORD_WAND]);
  legBovenwand(plaats, [OOST_V, NOORD_WAND], [NOORDHAL.engte, NOORD_WAND]);
  legBovenwand(plaats, [VOOR_V, NOORD_WAND], [VOOR_V, 15.2]);
  // Waar geen winkel of deur zit, is de wand dicht.
  for (const [van, tot] of [[NOORD_WAND, -25.3], [DIENST.tot, 15.2]] as const) {
    legHalwand(plaats, [VOOR_V, tot], [VOOR_V, van]);
    plaats.hindernis(rechthoek(-27, van, VOOR_V, tot), 0, 9);
  }
  legHalwand(plaats, [5.9, NOORD_WAND], [OOST_V, NOORD_WAND]);
  plaats.hindernis(rechthoek(5.9, -46, OOST_V, NOORD_WAND), 0, 9);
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
