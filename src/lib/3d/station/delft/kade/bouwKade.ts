import * as THREE from 'three';
import { maakPleinmateriaal } from '../../../omgeving/bijzonder/stationsplein/materiaal';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { opLijn } from '../../basis/lijnwerk';
import { rechthoek } from '../../basis/stelsel';
import { buis, doos, schijf, stang, type Verf } from '../../basis/vormen';
import { licht, STAAL } from '../../onderdelen/verven';
import { HAL_Y, TUSSEN_Y } from '../plan';
import { bouwDoorgang } from './doorgang';
import { naast, verdeelLijn } from './leggen';
import { kadeY, muurY, NOORD_U, padY, waterV, ZUID_U } from './lijn';
import { DEK_Y, HEKKEN, maakRuwbouw } from './ruwbouw';
import { KADETRAP, TRAPEINDEN, TRAPRAND, TRAPVOET_Y } from './trap';
import { DEKRANDEN, DOORGANG, GEBOUW_ZUID, KADEVLOER, PIJLERS, STALLINGWAND, TRAP, ZUILEN, ZUIL_M } from './vlakken';

/** De vloeren steken een stukje over elkaar en over de straat. */
const OVER_M = 0.4;
const ZUILVERF: Verf = { kleur: '#cfccc2', ruw: 0.75 };
/** Lantaarns langs het water, naar foto's; de precieze plek is geschat. */
const LANTAARNS = [-42, -16, 7, 36, 60, 104, 128];
/** Lampen in het dek boven het pad. */
const DEKLAMPEN: readonly Punt[] = [
  [37, 15], [37.5, 20.5], [34.8, 30], [35.2, 40], [36, 50],
  [37.5, 62], [44, 72], [47.5, 72], [45.5, 78], [49, 77.5],
];
/** Van zo ver zie je de kade nog; de zaal zelf kijkt er alleen door de doorgang op uit. */
const [ZICHT_M, ZAAL_V] = [190, 2];
/** Verder naar het westen staat het station ervoor. */
const WEST_V = -25;

/** Alleen wie op straat, op de kade of in de stalling staat ziet de kade. */
const ziet = ({ x: v, y, z: u }: { x: number; y: number; z: number }) => y > TUSSEN_Y - 1.5 && v > WEST_V && (y > -3.9 || v > ZAAL_V)
  && Math.hypot(Math.max(0, 19 - v, v - 68), Math.max(0, NOORD_U - u, u - ZUID_U)) < ZICHT_M;

/** Klinkers, muren en dek hebben hetzelfde materiaal als het plein, zodat de zon er gewoon op schijnt. */
function zetRuwbouw(plaats: Bouwplaats) {
  const vorm = new THREE.Mesh(maakRuwbouw(), maakPleinmateriaal({ value: new THREE.Vector3(0, 0, 1e6) }));
  [vorm.castShadow, vorm.receiveShadow] = [true, true];
  plaats.bewegers.push({ laag: 'boven', groep: new THREE.Group().add(vorm), ververs: (_, ik) => void (vorm.visible = ziet(ik)) });
}

function zetLantaarn(plaats: Bouwplaats, u: number) {
  const v = waterV(u) - 0.25;
  const voet = Math.max(muurY(u), padY(u));
  const top = Math.max(voet, -1.2) + 5.6;
  plaats.lak(
    stang([v, voet, u], [v, top, u], 0.06, STAAL, 6), stang([v + 0.35, top - 0.05, u], [v - 1.1, top + 0.12, u], 0.03, STAAL, 5),
    doos([0.62, 0.09, 0.28], [v - 1.3, top + 0.12, u], STAAL), doos([0.5, 0.02, 0.2], [v - 1.3, top + 0.065, u], licht('#fff4dc', 0.7)),
  );
}

/** Pijlers, lampen, lantaarns en de hekken op het dek. */
function zetLos(plaats: Bouwplaats) {
  plaats.apart(ziet, () => {
    for (const [v, u] of PIJLERS) plaats.lak(buis(ZUIL_M, DEK_Y - muurY(u), [v, muurY(u), u], ZUILVERF, 12));
    for (const [v, u] of ZUILEN) plaats.lak(buis(ZUIL_M, DEK_Y - kadeY(v, u) + 0.05, [v, kadeY(v, u) - 0.05, u], ZUILVERF, 12));
    for (const [v, u] of DEKLAMPEN) plaats.lak(schijf(0.14, [v, DEK_Y - 0.02, u], licht('#fff1da', 1), 8));
    for (const u of LANTAARNS) zetLantaarn(plaats, u);
    for (const rand of Object.values(DEKRANDEN)) zetGlashek(plaats, rand);
  });
}

/** Glazen hek met schuine staanders op de rand van het dek. */
function zetGlashek(plaats: Bouwplaats, rand: readonly Punt[]) {
  const lijn = naast(rand, 0.15);
  plaats.vlak('glas').wand(lijn, HAL_Y + 0.08, HAL_Y + 0.98, { onder: 1 });
  lijn.slice(1).forEach((b, i) => plaats.lak(stang([lijn[i]![0], HAL_Y + 1.08, lijn[i]![1]], [b[0], HAL_Y + 1.08, b[1]], 0.035, STAAL, 6)));
  for (const { v, u, hoek } of opLijn(lijn, 2)) {
    plaats.lak(doos([0.12, 1.06, 0.03], [v, HAL_Y + 0.53, u], STAAL, { draai: [0, (hoek * 180) / Math.PI, 0] }));
  }
  versper(plaats, lijn, () => HAL_Y);
}

/** Langs deze lijn loop je niet door: van de grond tot de bovenkant van een hek. */
function versper(plaats: Bouwplaats, ruw: readonly Punt[], y: (u: number) => number, dik = 0.06) {
  const lijn = verdeelLijn(ruw);
  lijn.slice(1).forEach((b, i) => {
    const a = lijn[i]!;
    const [een, ander] = [naast([a, b], dik), naast([a, b], -dik)];
    plaats.hindernis([een[0]!, een[1]!, ander[1]!, ander[0]!], Math.min(y(a[1]), y(b[1])), Math.max(y(a[1]), y(b[1])) + 1.1);
  });
}

function legVloeren(plaats: Bouwplaats) {
  const kade = KADEVLOER.map(([v, u]): Punt => [v, u <= NOORD_U ? u - OVER_M : u >= ZUID_U ? u + OVER_M : u]);
  plaats.vloer({ id: 'stallingkade', soort: 'gang', laag: 'klinker', vlak: kade, hoogte: kadeY });
  // De doorgang steekt aan beide kanten over de vloer ernaast.
  const door = DOORGANG.map(([v, u]): Punt => (v < 26 ? [v - OVER_M, u] : v > 35.5 ? [v + OVER_M, u] : [v, u]));
  plaats.vloer({ id: 'stallingdoorgang', soort: 'gang', laag: 'steen', vlak: door, hoogte: kadeY, geschat: true });
  plaats.vloer(KADETRAP);
}

function zetHindernissen(plaats: Bouwplaats) {
  for (const [v, u] of ZUILEN) plaats.hindernis(rechthoek(v - ZUIL_M, u - ZUIL_M, v + ZUIL_M, u + ZUIL_M), TUSSEN_Y, DEK_Y);
  versper(plaats, HEKKEN.station, () => HAL_Y);
  versper(plaats, HEKKEN.water, padY);
  // De plaat tussen de zaal en de doorgang, en de rand van de trap.
  versper(plaats, [[25.6, 73.44], STALLINGWAND.at(-1)!], () => TUSSEN_Y, 0.1);
  plaats.hindernis(TRAPRAND, TRAPVOET_Y - 0.8, HAL_Y + 1);
  versper(plaats, [TRAP.gebouw[0], TRAP.gebouw[1], ...GEBOUW_ZUID.slice(1, -1), [60.2, ZUID_U - 3]], () => HAL_Y);
}

/** De lage kade langs de gracht: het verdiepte fietspad onder de twee bruggen, met de ingang van de grote stalling. */
export function bouwKade(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  bouwDoorgang(plaats, ziet);
  plaats.laag = 'boven';
  zetRuwbouw(plaats);
  zetLos(plaats);
  legVloeren(plaats);
  zetHindernissen(plaats);
  for (const [id, u, graden] of [['stalling-gracht', NOORD_U + 1.5, 170], ['stalling-zuid', ZUID_U - 1.5, -10]] as const) {
    const v = waterV(u) - 3;
    plaats.plek({ id, soort: 'stalling', eind: 'boven', v, u, y: kadeY(v, u), graden, vloer: 'stallingkade' });
  }
  for (const { id, eind, plek: [v, u], y } of TRAPEINDEN) {
    plaats.plek({ id, soort: 'trap', eind, v, u, y, graden: 167, vloer: 'kadetrap' });
  }
  plaats.laag = 'onder';
}
