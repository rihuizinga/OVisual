import * as THREE from 'three';
import type { Voorziening } from '@/services/ov/types';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos, verf } from '../basis/vormen';
import { hangWegwijzer, zetReclame } from '../onderdelen/bewegwijzering';
import { DONKERSTAAL, HOUT, WIT } from '../onderdelen/verven';
import { bouwPand, type Pandkeuze } from '../winkels/bouwPand';
import type { Deurwerk } from '../bewegend/deuren';
import { BOCHT_Y, NOORDHAL, NOORDPANDEN } from './noordhal/plan';
import { bouwToilet, DEUR, DEURGAT } from './toilet';
import type { Winkelpand } from '../winkels/pand';
import { maakZaak, type Zaak } from '../winkels/zaak';

const VOOR_V = -20.2;
export const NOORD_WAND = -39.8;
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
  { past: /Servicemedewerkers/, pand: west(-9, 8.4) },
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
  if (!gevonden) return null;
  const zaak = maakZaak(gevonden);
  return /Servicemedewerkers/.test(gevonden.naam) ? { ...zaak, naam: 'NS Service', vlak: '#0b3b91', letters: '#ffffff' } : zaak;
}

/** Zaken langs de west- en noordkant van de hal, met daarboven een houten wand tot aan het gewelf. */
export function bouwWinkels(
  plaats: Bouwplaats,
  voorzieningen: readonly Voorziening[],
  { deurwerk, ...keuze }: Pandkeuze & { deurwerk: Deurwerk },
) {
  plaats.laag = 'boven';
  for (const { past, pand } of PLEKKEN) bouwPand(plaats, pand, kiesZaak(voorzieningen, past), keuze);
  const hout = plaats.vlak('hout');
  const [boven, half] = [HOOG + 0.6, { onder: 0.8 }];
  hout.wand(
    [
      [VOOR_V, 18],
      [VOOR_V, NOORD_WAND],
      [17.2, NOORD_WAND],
    ],
    boven,
    9,
  );
  hout.wand(
    [
      [VOOR_V, 15.2],
      [VOOR_V, 12],
    ],
    0,
    boven,
    half,
  );
  // Zonder winkel is de wand dicht, met een paar reclames erop.
  for (const [van, tot] of [[NOORD_WAND, -25.3], [DIENST.tot, 12]] as const) {
    hout.wand([[VOOR_V, tot], [VOOR_V, van]], 0, boven, half);
    plaats.hindernis(rechthoek(-27, van, VOOR_V + 0.05, tot), 0, 9);
  }
  [-36.5, -32.5, -28.5, 7.8].forEach((u, i) => zetReclame(plaats, { laag: 'boven', v: VOOR_V + 0.4, y: 0, u, graden: 90 }, i));
  plaats.hindernis(rechthoek(-27, 12, VOOR_V + 0.1, 18), 0, 9);
  plaats.lak(
    doos([0.1, 0.12, 57.8], [VOOR_V + 0.06, boven + 0.02, -10.9], HOUT),
    doos([37.4, 0.12, 0.1], [-1.5, boven + 0.02, NOORD_WAND + 0.06], HOUT),
  );
  diensten(plaats, voorzieningen, deurwerk);
  stadskantoor(plaats);
}

/** Toiletten, kluisjes, waterkraan en hartstarter; alleen wat volgens NS op dit station is. */
function diensten(plaats: Bouwplaats, voorzieningen: readonly Voorziening[], deurwerk: Deurwerk) {
  const is = (past: RegExp) => voorzieningen.some(({ naam }) => past.test(naam));
  const { van, tot } = DIENST;
  const wc = is(/^Toilet/);
  const wand = (a: number, b: number, onder: number) =>
    plaats.vlak('hout').wand([[VOOR_V, b], [VOOR_V, a]], onder, HOOG + 0.6, { onder: 0.8 });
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

/** Donker glas in een vlakke boog boven de pui. Zoals op een foto van de eigenaar; de maat is geschat. */
function glasboog(plaats: Bouwplaats, van: number, tot: number, u: number) {
  const [onder, half] = [HOOG + 0.55, (tot - van) / 2 - 0.15];
  const boog = (extra: number) => {
    const vorm = new THREE.Shape().moveTo(-half - extra, 0);
    for (let i = 0; i <= 24; i++) {
      const x = (i / 12 - 1) * (half + extra);
      vorm.lineTo(x, (1.35 + extra) * Math.sqrt(Math.max(0, 1 - (x / (half + extra)) ** 2)));
    }
    return new THREE.ShapeGeometry(vorm);
  };
  plaats.lak(
    verf(boog(0.12).translate((van + tot) / 2, onder, u + 0.03), WIT),
    verf(boog(0).translate((van + tot) / 2, onder, u + 0.045), { kleur: '#14181b', ruw: 0.12, metaal: 0.4 }),
  );
}

/** Naast de winkels ligt achter glas de publiekshal van het stadskantoor; die is niet open voor reizigers. */
function stadskantoor(plaats: Bouwplaats) {
  const [van, tot, u] = [5.9, 17.2, NOORD_WAND];
  plaats.vlak('glas').wand(
    [
      [van, u],
      [tot, u],
    ],
    0,
    HOOG + 0.6,
    { onder: 1 },
  );
  plaats.vlak('hout').wand(
    [
      [van, -45.9],
      [tot - 1.5, -45.9],
    ],
    0,
    HOOG + 0.6,
    { onder: 0.75 },
  );
  plaats.vlak('beton').vlak(rechthoek(van, -46, tot, u), HOOG + 0.6, [], 1.3);
  for (let v = van; v < tot; v += 1.88) plaats.lak(doos([0.07, HOOG + 0.6, 0.14], [v, 0, u], DONKERSTAAL));
  plaats.plaats('servicebalie', 10, 0, -43, 180);
  plaats.plaats('plantenbak', 14, 0, -43.6, 0);
  glasboog(plaats, van, tot, u);
  plaats.hindernis(rechthoek(van, -46, tot, u + 0.08), 0, 9);
}
