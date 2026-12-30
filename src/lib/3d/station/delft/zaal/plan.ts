import * as THREE from 'three';
import { linksom, rijvak, wandzijden, ZAALVAKKEN, type Bord, type Blok, type Zaal } from '../../../fiets';
import type { Punt } from '../../../spoor/spoorpad';
import type { Stand } from '../../../wereld/typen';
import { KADEDEUR } from '../kade/deur';
import { STALLINGDRAAI } from '../stallingpoort/plan';
import { ZAALDEUR } from './baan';
import { HOOG_M } from './maat';
import { maakRijen, RIJ_M, RIJEN } from './rijen';
import { ACHTER, DEUR, GRACHTHOEK, winkelvakken, WINKELFIETSEN } from './winkel';

/**
 * De grote stalling onder het Stationsplein, in de maten van het station: v dwars op het spoor, u erlangs. Wat gemeten is en wat
 * geschat, staat in `docs/stalling-delft.md`.
 *
 * De stalling zelf rekent met de fietsroute als x = 0: x loopt naar het noorden en -z naar het westen.
 */
export const OORSPRONG = { v: 32, u: 84, graden: -90 } as const;

/** Waar je binnenkomt vanaf de poortjes. */
const INGANG: readonly [Punt, Punt] = [[-4.4, 15], [7.4, 15]];
/** Tot hier is de wand langs de helling naar het plein open: daar kom je met je fiets de stalling in. */
export const HELLINGDEUR = 16.6;
const NAAST_HELLING: readonly [Punt, Punt] = [[-4.4, HELLINGDEUR], INGANG[0]];
/** De geribbelde plaat tussen de zaal en de onderdoorgang, van beide kanten. Westelijk ervan is het open tot aan de route. */
const PLAAT: Punt[] = [[32, 70], [24.5, 73.57], [24.65, 73.89], KADEDEUR[0]];
/** Voorbij de open kant naar de gracht staat de pui van de winkel in de doorgang; die tekent de winkel zelf. */
const PUI: readonly [Punt, Punt] = [KADEDEUR[1], GRACHTHOEK];

/** Om de schacht van de perrontrappen en om de helling naar het plein heen. */
export const OMTREK: Punt[] = [
  ...INGANG, [7.4, 23.7], [32, 23.7], ...PLAAT, ...PUI, ...ACHTER, [17, 139.7], [-19, 139.7],
  ...ZAALDEUR, [-19, 23.7], [-7.4, 23.7], [-7.4, 33.2], [-4.4, 33.2], NAAST_HELLING[0],
];

/** De oranje route: rond aan beide einden, met een bocht naar de gracht. */
const RAND: Punt[] = [
  [-14.8, 84.8], [-13.4, 81.4], [-10, 80], [-5, 80.1], [0, 80.8], [5, 81.3], [10, 80.6], [15, 77.4], [19, 75.9], [22.6, 76.1],
  [24.6, 78.8], [23.2, 82.1], [19, 84], [15.6, 85.8], [12.6, 88.2], [9, 88.6], [5, 87.9], [1, 88.3], [-4, 87.7], [-9, 88.8], [-13, 88.2],
];
/** De eerste staat vlak achter het zebrapad, aan de kant van de gracht. */
const KOLOMMEN: Punt[] = [[20, 81.2], [8.8, 84.4], [1.2, 86.4], [-3.2, 81.9]];
/** Twintig strepen, geteld op foto's: over de hele breedte van de route, van de rekken naar de deur van Fiets & Service. */
const ZEBRA = Array.from({ length: 20 }, (_, i): [Punt, Punt] => [[16.9, 76.6 + i * 0.37], [19.1, 76.8 + i * 0.37]]);
/** Donkere mat tussen het zebrapad en de deur. */
const MAT: Punt[] = [[17.4, 84.05], [19.6, 83.85], DEUR[1], DEUR[0]];

/** Van stationsmaten naar die van de stalling. */
export const naarZaal = ([v, u]: Punt): Punt => [OORSPRONG.u - u, v - OORSPRONG.v];
const stand = (v: number, u: number, graden: number): Stand => {
  const [x, z] = naarZaal([v, u]);
  return { x, y: 0, z, hoek: ((graden - OORSPRONG.graden) * Math.PI) / 180 };
};

function vloeiend(punten: readonly Punt[], aantal: number): Punt[] {
  const lijn = new THREE.CatmullRomCurve3(punten.map(([v, u]) => new THREE.Vector3(v, 0, u)), true);
  return lijn.getSpacedPoints(aantal).slice(0, -1).map(({ x, z }): Punt => [x, z]);
}

const maakBlokken = (): Blok[] => maakRijen().map(({ letter, v, van, tot }) => ({
  letter, van: OORSPRONG.u - tot, tot: OORSPRONG.u - van, z: v - RIJ_M / 2 - OORSPRONG.v,
}));

/** Tussen twee rijen aan dezelfde kant, vlak naast de koppen van de rekken. */
function zuilenVan(noord: boolean) {
  const rijen = RIJEN.filter((rij) => rij.noord === noord);
  return rijen.slice(1).flatMap(({ v, van, tot, gaten }, i): Punt[] => {
    const buur = rijen[i]!;
    const [muur, route] = [Math.min(van, buur.van) - 0.4, Math.max(tot, buur.tot) + 0.4];
    const bijRoute = noord ? route : muur;
    // Langs de route staat er om de twee rijen een.
    return [[v, noord ? muur : route], [v, gaten[0]![0] + 0.4], ...(i % 2 ? [[v, bijRoute] satisfies Punt] : [])];
  });
}

/** Bord dat je leest als je de kant van `graden` op loopt; 0 is naar het noorden, tegen `u` in. */
const bord = (vak: Bord['vak'], [v, u]: Punt, breed: number, graden: number, y = HOOG_M - 0.42): Bord => {
  const [x, z] = naarZaal([v, u]);
  return { vak, plek: [x, y, z], breed, draai: -(graden - OORSPRONG.graden) };
};

/** Boven het begin van elke rij, van beide kanten te lezen, met een pijl de gang in. */
const rijborden = () => RIJEN.flatMap(({ v, noord, van, tot }, i): Bord[] => {
  const plek: Punt = [v - RIJ_M / 2 + 0.6, noord ? tot + 0.2 : van - 1];
  return [
    bord(rijvak(i, noord ? 'links' : 'rechts'), plek, 2.3, 90),
    bord(rijvak(i, noord ? 'rechts' : 'links'), [plek[0] + 0.03, plek[1]], 2.3, -90),
  ];
});

const { station, coender, centrum, brommer, hand, pomp, balie, groot, service } = ZAALVAKKEN;
/** Onder het verlaagde plafond hangt een bord lager. */
const LAAG = HOOG_M - 0.56;
const BORDEN = () => [
  ...rijborden(),
  bord(hand, [1.5, 23.6], 1.9, 180),
  bord(station, [5.7, 25], 2, 0), bord(station, [3.35, 53.8], 2, 0), bord(station, [3.35, 90], 2, 0),
  bord(coender, [-2, 84.6], 2.2, -90, LAAG), bord(coender, [-18.7, 98.4], 2.2, -90), bord(brommer, [6, 83.4], 1.8, -90, LAAG),
  bord(centrum, [12, 85], 2.2, 90, LAAG),
  bord(pomp, [17.16, 91.5], 0.95, -90, 1.95), bord(balie, [9.6, 25.35], 1.3, 0, 0.62), bord(groot, [-18.86, 29], 2.2, -90, 1.95),
  bord(service, [24, 84.48], 1.9, 166, 2.35),
];

const GROOT = ['#20262b', '#6f8f86', '#2e4a63', '#8a5a44', '#4c5d44', '#7a2f2b', '#20262b'];

/** Fietsen met kratten en kinderzitjes langs de westwand, en huurfietsen ertegenover als de bron die noemt. */
function losseFietsen(): Zaal['los'] {
  const rij = (id: string, v: number, u: number, type: 'moederfiets' | 'stadsfiets', kleur: string) => {
    const [x, z] = naarZaal([v, u]);
    return { id, type, kleur, houding: { x, y: 0, z, hoek: 0, stijging: 0 } };
  };
  return [
    ...GROOT.map((kleur, i) => rij(`los ${i + 1}`, -17.5, 25.4 + i * 1.05, 'moederfiets', kleur)),
    ...WINKELFIETSEN.map(({ id, type, kleur, v, u, y, dwars }) => {
      const [x, z] = naarZaal([v, u]);
      return { id, type, kleur, houding: { x, y, z, hoek: dwars ? Math.PI / 2 : 0, stijging: 0 } };
    }),
    ...Array.from({ length: 6 }, (_, i) => rij(`huur ${i + 1}`, -13, 25 + i * 0.55, 'stadsfiets', '#e8b51c')),
  ];
}

/** Elke zijde van de omtrek is een muur, een geribbelde plaat, een ruit of een doorgang. */
function verdeelWanden(omtrek: Punt[]) {
  const ligtOp = (punten: readonly Punt[]) => {
    const alle = punten.map((punt) => naarZaal(punt).join());
    return ({ van, tot }: { van: Punt; tot: Punt }) => alle.includes(van.join()) && alle.includes(tot.join());
  };
  const [ingang, uitgang, plaat, pui, gracht, helling] = [INGANG, ZAALDEUR, PLAAT, PUI, KADEDEUR, NAAST_HELLING].map(ligtOp);
  const zijden = wandzijden(omtrek, []);
  return {
    golfplaat: zijden.filter(plaat!), ruiten: zijden.filter(pui!),
    wanden: zijden.filter((zijde) => ![ingang, uitgang, plaat, pui, gracht, helling].some((op) => op!(zijde))),
  };
}

const RONDLAMPEN: Punt[] = [
  [-17, 83], [-17, 88], [-17, 93.5], [-12.5, 94], [-12, 98.5], [26.5, 77], [28, 81], [31.5, 75], [32.5, 79.5],
];

function maakLampen(): Pick<Zaal, 'lampen' | 'rondlampen'> {
  const lijn = (a: Punt, b: Punt) => ({ van: naarZaal(a), tot: naarZaal(b) });
  return {
    lampen: [
      lijn([-4, 19], [7, 19]), lijn([-3.6, 27.5], [31, 27.5]), lijn([-18, 29], [-8, 29]), lijn([-18.5, 34.5], [-1, 34.5]),
      lijn([-17, 101], [-17, 138]), lijn([-14, 138], [16, 138]), lijn([-18, 55.5], [31, 55.5]), lijn([-14, 112.5], [16, 112.5]),
    ],
    rondlampen: RONDLAMPEN.map(naarZaal),
  };
}

/** Beton zonder strepen, bij de helling en bij de open kant naar de gracht. */
const DOORGANGEN: Punt[][] = [
  [[-19, 83], [-8, 80.4], [-8, 88.4], [-14.6, 100.4], [-19, 101.4]], [[22.4, 75.8], [25.8, 74], [25.8, 83.6], [22.6, 83]],
];

export function maakZaalplan(): Zaal {
  const omtrek = linksom(OMTREK.map(naarZaal));
  return {
    omtrek, ...verdeelWanden(omtrek), hoog: HOOG_M, blokken: maakBlokken(), rijen: RIJEN,
    zuilen: [...[true, false].flatMap(zuilenVan), [28.5, 78] satisfies Punt].map(naarZaal),
    route: {
      rand: linksom(vloeiend(RAND, 200).map(naarZaal)), kolommen: KOLOMMEN.map(naarZaal),
      zebra: ZEBRA.map(([a, b]) => [naarZaal(a), naarZaal(b)] as const), mat: MAT.map(naarZaal),
      door: DOORGANGEN.map((vlak) => linksom(vlak.map(naarZaal))),
    },
    stapborden: [
      { ...stand(6, 90.2, -90), soort: 'dagen' }, { ...stand(-8.4, 90.3, 90), soort: 'stap' }, { ...stand(-6, 78.6, -90), soort: 'stap' },
    ],
    inbouw: winkelvakken(naarZaal, HOOG_M),
    draaideuren: STALLINGDRAAI.map((gat) => gat.map(naarZaal)), ...maakLampen(), borden: BORDEN(), los: losseFietsen(),
    onderdelen: { balie: stand(14.1, 28.9, 0), pomp: stand(22.95, 89.9, 180), palen: stand(1.5, 21, 0) },
    // Vlak bij de ingang vanaf de poortjes.
    begin: '11c 2',
  };
}
