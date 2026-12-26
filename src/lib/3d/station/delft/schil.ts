import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats } from '../basis/bouwplaats';
import { balk, lint, opLijn } from '../basis/lijnwerk';
import { rechthoek } from '../basis/stelsel';
import { doos, stang, type Verf } from '../basis/vormen';
import { DONKERSTAAL, licht, STAAL } from '../onderdelen/verven';
import { POORTVLOEREN } from './doorgangen';
import { HAL, HAL_Y, liftgat, NOORD_U, PLAFOND_Y, SCHACHT_V, TUSSEN_Y, TUSSENVLOER, VIDE, VLOERDIK_Y, ZUID_U } from './plan';

const RAND: Verf = { kleur: '#e6e7e4', ruw: 0.5 };

/** Glazen hek met een houten handregel. Slaat stukken over waar een trap begint. */
export function balustrade(plaats: Bouwplaats, lijn: readonly Punt[], y: number, hindernis = true) {
  const glas = plaats.vlak('glas');
  glas.wand(lijn, y + 0.04, y + 1.02, { onder: 1 });
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (lengte < 0.2) continue;
    plaats.lak(stang([a[0], y + 1.06, a[1]], [b[0], y + 1.06, b[1]], 0.03, { kleur: '#a87444', ruw: 0.45 }, 8));
    const [nv, nu] = [(-(b[1] - a[1]) / lengte) * 0.06, ((b[0] - a[0]) / lengte) * 0.06];
    if (hindernis)
      plaats.hindernis(
        [
          [a[0] - nv, a[1] - nu],
          [b[0] - nv, b[1] - nu],
          [b[0] + nv, b[1] + nu],
          [a[0] + nv, a[1] + nu],
        ],
        y,
        y + 1.1,
      );
  }
  for (const { v, u } of opLijn(lijn, 1.5)) plaats.lak(doos([0.05, 1.05, 0.05], [v, y, u], STAAL));
}

/** Hekken rond de vide; open bij de roltrappen, de trappen en de liften. */
function hekken(plaats: Bouwplaats) {
  const paren = (lijn: readonly Punt[]) => [lijn, lijn.map(([v, u]): Punt => [-v, u])];
  const boven: Punt[][] = [
    [
      [2.35, NOORD_U],
      [3.6, NOORD_U],
      [3.6, -12.1],
    ],
    [
      [6.4, -12.1],
      [6.4, NOORD_U],
      [12.2, NOORD_U],
      [12.2, 3.05],
    ],
    [
      [12.2, 5.35],
      [12.2, 11],
      [0, 11],
    ],
  ];
  for (const lijn of boven.flatMap(paren)) balustrade(plaats, lijn, HAL_Y);
  plaats.laag = 'onder';
  const tussen: Punt[][] = [
    [
      [2.35, -2.7],
      [3.6, -2.7],
      [3.6, -6],
    ],
    [
      [6.4, -6],
      [6.4, -2.7],
      [7.7, -2.7],
      [7.7, -4.6],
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
  plaats.vlak('hal').vlak(HAL, HAL_Y + 0.025, [VIDE]);
  vloerrand(plaats, VIDE, HAL_Y + 0.02, VLOERDIK_Y);
  plaats.vloer({ id: 'hal', soort: 'hal', vlak: HAL, gaten: [VIDE, ...POORTVLOEREN, ...panden], hoogte: () => HAL_Y });
}

function tussenvloer(plaats: Bouwplaats) {
  const gaten = [-1, 1].map(liftgat);
  plaats.vlak('perron').vlak(TUSSENVLOER, TUSSEN_Y, gaten);
  plaats.vlak('beton').vlak(TUSSENVLOER, TUSSEN_Y - 0.5, gaten, 1.25);
  vloerrand(plaats, TUSSENVLOER, TUSSEN_Y, TUSSEN_Y - 0.5);
  plaats.vloer({ id: 'tussen', soort: 'gang', vlak: TUSSENVLOER, gaten, hoogte: () => TUSSEN_Y });
  // Lichtlijnen onder de tussenverdieping, boven het perron.
  for (const v of [-6.2, -12.9, 6.2, 12.9]) plaats.lak(doos([0.14, 0.05, 13], [v, TUSSEN_Y - 0.55, 4], licht('#fff1da', 1)));
}

/** Wanden en plafond van de ruimte rond de tussenverdieping. */
function schachtwanden(plaats: Bouwplaats) {
  const tegel = plaats.vlak('accentwand');
  const onder = PLAFOND_Y - 0.12;
  for (const kant of [-1, 1]) {
    tegel.wand(
      [
        [kant * SCHACHT_V, NOORD_U],
        [kant * SCHACHT_V, ZUID_U],
      ],
      onder,
      VLOERDIK_Y,
    );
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
      .vlak('hal')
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

/** Fietsenstalling achter glas, naast de tussenverdieping. */
function stalling(plaats: Bouwplaats) {
  const glas = plaats.vlak('glas');
  glas.wand(
    [
      [-7.4, 12.7],
      [-7.4, 24],
    ],
    TUSSEN_Y,
    VLOERDIK_Y,
  );
  glas.wand(
    [
      [7.4, 12.7],
      [7.4, 24],
    ],
    TUSSEN_Y,
    VLOERDIK_Y,
  );
  glas.wand(
    [
      [-7.4, 15],
      [7.4, 15],
    ],
    TUSSEN_Y,
    VLOERDIK_Y,
  );
  plaats.vlak('accent').vlak(rechthoek(-7.4, 15, 7.4, 24), TUSSEN_Y);
  plaats.vlak('beton').vlak(rechthoek(-7.4, 15, 7.4, 24), TUSSEN_Y - 0.5);
  plaats.vlak('beton').wand(
    [
      [-7.4, 24],
      [7.4, 24],
    ],
    PLAFOND_Y - 0.12,
    VLOERDIK_Y,
  );
  for (const v of [-7.4, -4.9, -2.5, 0, 2.5, 4.9, 7.4])
    plaats.lak(doos([0.06, VLOERDIK_Y - TUSSEN_Y, 0.08], [v, TUSSEN_Y, 15], DONKERSTAAL));
  for (const kant of [-1, 1])
    for (const u of [12.7, 15, 18, 21, 24]) plaats.lak(doos([0.08, VLOERDIK_Y - TUSSEN_Y, 0.06], [kant * 7.4, TUSSEN_Y, u], DONKERSTAAL));
  for (const v of [-5, -1.7, 1.7, 5]) {
    plaats.plaats('tweelaagsrek', v, TUSSEN_Y, 17.2, 0);
    plaats.plaats('tweelaagsrek', v, TUSSEN_Y, 21.6, 180);
  }
  plaats.hindernis(rechthoek(-7.4, 14.9, 7.4, 24), TUSSEN_Y, VLOERDIK_Y);
}

/** Hal, tussenverdieping en alles wat ze scheidt. */
export function bouwSchil(plaats: Bouwplaats, panden: readonly Punt[][]) {
  halvloer(plaats, panden);
  hekken(plaats);
  plaats.laag = 'onder';
  tussenvloer(plaats);
  schachtwanden(plaats);
  stalling(plaats);
  // Geleidelijnen van de poortjes naar de roltrappen en van de roltrappen naar de perrontrappen.
  const geleide: Verf = { kleur: '#f1efe8', ruw: 0.75 };
  for (const x of [-0.12, -0.04, 0.04, 0.12]) {
    plaats.lak(lint([-2.4, 7.6], () => 3.1 + x, 0.03, TUSSEN_Y + 0.006, geleide));
    for (const kant of [-1, 1]) plaats.lak(doos([6.2, 0.006, 0.03], [kant * 6.2, TUSSEN_Y, 0.4 + x], geleide));
  }
  plaats.laag = 'boven';
}
