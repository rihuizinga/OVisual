import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { balk } from '../basis/lijnwerk';
import { rechthoek } from '../basis/stelsel';
import { doos, type Verf } from '../basis/vormen';
import { licht } from '../onderdelen/verven';
import { legGeleidelijn } from '../onderdelen/geleiding';
import { balustrade } from '../onderdelen/hek';
import { POORTVLOEREN } from './doorgangen';
import { KASTGAT, POORTGATEN, STALLINGDRAAI } from './stallingpoort/plan';
import { GEMEENTEGATEN, GEMEENTEVLOER } from './gemeentepui/plan';
import { DRAAIGATEN } from './ingang/draaideur/maten';
import { HAL, HAL_Y, HALTRAP, liftgat, NOORD_U, PLAFOND_Y, SCHACHT_V, TUSSEN_Y, TUSSENVLOER, VIDE, VLOERDIK_Y, ZUID_U } from './plan';

/** Op de tussenverdieping zijn de ribbels grijsbruin, veel donkerder dan boven; van een foto van de eigenaar. */
const LIJNTINT = 0.3;
const RAND: Verf = { kleur: '#97948c', ruw: 0.6 };

const paren = (lijn: readonly Punt[]) => [lijn, lijn.map(([v, u]): Punt => [-v, u])];
/** Hekken rond de vide; open bij de roltrappen, de trappen en de liften. */
export const VIDEHEKKEN: readonly (readonly Punt[])[] = ([
  [
    [3.13, NOORD_U],
    [HALTRAP[0], NOORD_U],
    [HALTRAP[0], -12.1],
  ],
  [
    [HALTRAP[1], -12.1],
    [HALTRAP[1], NOORD_U],
    [12.2, NOORD_U],
    [12.2, 3.05],
  ],
  [
    [12.2, 5.35],
    [12.2, 11],
    [0, 11],
  ],
] satisfies Punt[][]).flatMap(paren);

function hekken(plaats: Bouwplaats) {
  for (const lijn of VIDEHEKKEN) balustrade(plaats, lijn, HAL_Y);
  plaats.laag = 'onder';
  const tussen: Punt[][] = [
    [
      [3.13, -2.7],
      [HALTRAP[0], -2.7],
      [HALTRAP[0], -6],
    ],
    [
      [HALTRAP[1], -6],
      [HALTRAP[1], -4.6],
    ],
    [
      [12.1, -2.7],
      [13.2, -2.7],
    ],
    [
      [12.1, 10.8],
      [13.2, 10.8],
    ],
  ];
  for (const lijn of tussen.flatMap(paren)) balustrade(plaats, lijn, TUSSEN_Y);
  plaats.laag = 'boven';
}

/** Dikte van een vloer: onderkant en randen. */
function vloerrand(plaats: Bouwplaats, omtrek: readonly Punt[], boven: number, onder: number) {
  const rond = [...omtrek, omtrek[0]!];
  for (let i = 1; i < rond.length; i++) {
    const [a, b] = [rond[i - 1]!, rond[i]!];
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const graden = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
    plaats.lak(
      doos([0.04, boven - onder, lengte + 0.04], [(a[0] + b[0]) / 2, (boven + onder) / 2 - 0.002, (a[1] + b[1]) / 2], RAND, {
        draai: [0, graden, 0],
      }),
    );
  }
}

function halvloer(plaats: Bouwplaats, panden: readonly Punt[][]) {
  // Achter de boog houdt de vloer op bij de naad; daar begint die van de gemeente.
  plaats.vlak('hal').vlak(HAL, HAL_Y + 0.025, [VIDE, GEMEENTEVLOER]);
  vloerrand(plaats, VIDE, HAL_Y + 0.02, VLOERDIK_Y);
  const gaten = [VIDE, ...POORTVLOEREN, ...DRAAIGATEN, ...GEMEENTEGATEN, ...panden];
  plaats.vloer({ id: 'hal', soort: 'hal', laag: 'steen', vlak: HAL, gaten, hoogte: () => HAL_Y });
}

function tussenvloer(plaats: Bouwplaats) {
  const gaten = [-1, 1].map(liftgat);
  plaats.vlak('beige').vlak(TUSSENVLOER, TUSSEN_Y, gaten);
  plaats.vlak('beton').vlak(TUSSENVLOER, TUSSEN_Y - 0.5, gaten, 1.25);
  vloerrand(plaats, TUSSENVLOER, TUSSEN_Y, TUSSEN_Y - 0.5);
  const dicht = [...gaten, ...POORTGATEN, KASTGAT, ...STALLINGDRAAI];
  plaats.vloer({ id: 'tussen', soort: 'gang', laag: 'steen', vlak: TUSSENVLOER, gaten: dicht, hoogte: () => TUSSEN_Y });
  // Lichtlijnen onder de tussenverdieping, boven het perron.
  for (const v of [-6.2, -12.9, 6.2, 12.9]) plaats.lak(doos([0.14, 0.05, 13], [v, TUSSEN_Y - 0.55, 4], licht('#fff1da', 1)));
}

/** Korte wanden en plafond van de ruimte rond de tussenverdieping; de lange wanden zijn van glas (`versiering/zijglas.ts`). */
function schachtwanden(plaats: Bouwplaats) {
  const tegel = plaats.vlak('accentwand');
  const onder = PLAFOND_Y - 0.12;
  for (const kant of [-1, 1]) {
    plaats.lak(balk([NOORD_U, ZUID_U], () => kant * (SCHACHT_V - 0.05), [0.1, 0.3], onder, RAND));
    tegel.wand(
      [
        [kant * 7.4, ZUID_U],
        [kant * SCHACHT_V, ZUID_U],
      ],
      onder,
      VLOERDIK_Y,
    );
    plaats
      .vlak('beton')
      .vlak(rechthoek(Math.min(kant * 7.4, kant * SCHACHT_V), 11, Math.max(kant * 7.4, kant * SCHACHT_V), ZUID_U), VLOERDIK_Y, [], 0.9);
    plaats
      .vlak('beton')
      .vlak(rechthoek(Math.min(kant * 12.2, kant * SCHACHT_V), NOORD_U, Math.max(kant * 12.2, kant * SCHACHT_V), 11), VLOERDIK_Y, [], 1.2);
    for (const u of [14, 17, 20]) plaats.lak(doos([4.6, 0.05, 0.14], [kant * 10.2, VLOERDIK_Y - 0.05, u], licht('#fff1da', 1)));
  }
  tegel.wand(
    [
      [-SCHACHT_V, NOORD_U],
      [SCHACHT_V, NOORD_U],
    ],
    onder,
    VLOERDIK_Y,
  );
  plaats.lak(
    doos([SCHACHT_V * 2, 0.3, 0.1], [0, onder, NOORD_U + 0.05], RAND),
    doos([14.8, 0.05, 0.14], [0, VLOERDIK_Y - 0.05, 13], licht('#fff1da', 1)),
  );
  plaats.vlak('beton').vlak(rechthoek(-7.4, 11, 7.4, 24), VLOERDIK_Y, [], 1.2);
}

/** Hal, tussenverdieping en alles wat ze scheidt. */
export function bouwSchil(plaats: Bouwplaats, panden: readonly Punt[][]) {
  halvloer(plaats, panden);
  hekken(plaats);
  plaats.laag = 'onder';
  tussenvloer(plaats);
  schachtwanden(plaats);
  // Geleidelijnen van de poortjes naar de roltrappen en van de roltrappen naar de perrontrappen.
  legGeleidelijn(plaats, TUSSEN_Y, [
    [-9.3, 0.4],
    [3.1, 0.4],
    [9.3, 0.4],
  ], LIJNTINT);
  legGeleidelijn(plaats, TUSSEN_Y, [
    [3.1, -2.1],
    [3.1, 0.4],
  ], LIJNTINT);
  // Buiten de banken om naar de poortjes van de stalling.
  legGeleidelijn(plaats, TUSSEN_Y, [
    [7.2, 0.4],
    [7.2, 9],
    [1, 9],
    [1, 9.5],
  ], LIJNTINT);
  plaats.laag = 'boven';
}
