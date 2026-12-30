import type { Punt } from '../../../spoor/spoorpad';
import { legBalk, maakVorm, type Bak, type Plek } from '../../../omgeving/bijzonder/stationsplein/bak';
import { ligtIn } from '../../../spoor/wereld';
import { driehoeken } from '../../../omgeving/straat/vormen';
import { opLijn } from '../../basis/lijnwerk';
import { kadeY, langsWater, MUUR_VAN_U, muurV, muurY, NOORD_U, padY, waterV, ZUID_U } from './lijn';
import { legBand, legHelling, legWand, naast, vakken, verdeelLijn } from './leggen';
import { legTrap } from './trap';
import {
  BERM, DEKRANDEN, FIETSPAD, GEBOUW_NOORD, GEBOUW_ZUID, KADEGATEN, KADEVLOER, KEERMUUR, MOND, NAAST_M, PAD_M, STALLINGWAND, TRAP, ZIJPAD,
} from './vlakken';
import * as THREE from 'three';

/** Onderkant van het dek; dat is een halve meter dik. De plek is geschat. */
export const DEK_Y = -0.55;
/** Buitenkant van de kademuur, net over de rand van het water, tot onder de waterspiegel. */
const [BUITEN_M, DIEP_Y] = [0.12, -2.9];
/** Tot hier staat er een hek langs het water; verder naar het zuiden is de muur hoog genoeg. */
const HEK_TOT_U = 1;
/** Hier is het pad diep genoeg voor een muur met een hek aan de kant van het station. */
const DIEP_GENOEG_U = -48;

const kade = (u: number) => waterV(u) + BUITEN_M;
const vloerY = (v: number, u: number) => kadeY(v, u);
const voetY = (v: number, u: number) => kadeY(v, u) - 0.1;

/** Zo ver loopt de bestrating door over de straat, die acht centimeter lager ligt; het laatste eind zakt er net onder. */
const [AANLOOP_M, AANLOOP_Y] = [1.4, -0.1];

/** Flauwe aanloop van de straat naar het pad, aan beide einden. Zonder kijk je door een kier onder het pad door. */
function legAanloop(bak: Bak) {
  for (const [eind, naar, land] of [[NOORD_U, -1, KEERMUUR[0]![0]], [ZUID_U, 1, GEBOUW_ZUID.at(-1)![0]]] as const) {
    const rand = eind + naar * AANLOOP_M;
    const strook = (van: number, tot: number): Punt[] => [[van, eind], [tot, eind], [tot, rand], [van, rand]];
    const hoogte = (hoger: number) => (_: number, u: number) => hoger + ((AANLOOP_Y - hoger) * Math.abs(u - eind)) / AANLOOP_M;
    const pad = muurV(eind) - NAAST_M;
    legHelling(bak, driehoeken([strook(land, kade(eind))]), 'padband', hoogte(-0.004));
    legHelling(bak, driehoeken([strook(pad - PAD_M, pad)]), 'baksteen', hoogte(0.012));
  }
}

function legVloeren(bak: Bak) {
  legAanloop(bak);
  const dip = [54, 84] as const;
  legHelling(bak, vakken(KADEVLOER, dip), 'padband', vloerY);
  for (const pad of [FIETSPAD, ZIJPAD]) legHelling(bak, vakken(pad, dip), 'baksteen', (v, u) => vloerY(v, u) + 0.016);
  for (const rand of BERM) {
    const lijn = verdeelLijn(rand, 3);
    legBand(bak, naast(lijn, -0.12), naast(lijn, 0.12), 'beton', (v, u) => vloerY(v, u) + 0.03);
  }
  // Witte strepen in het midden van het pad.
  for (let u = NOORD_U + 4; u < ZUID_U - 2; u += 3) {
    const zij = (opzij: number) => [u, u + 0.35].map((op): Punt => [muurV(op) - 2.5 + opzij, op]);
    legBand(bak, zij(-0.08), zij(0.08), 'wit', (_, op) => padY(op) + 0.026);
  }
}

/** De lage muur aan het water, en noordelijker de rand van de kade. */
function legWaterkant(bak: Bak) {
  const lijn = (van: number, tot: number, v: (u: number) => number) => verdeelLijn(langsWater(van, tot, v), 4);
  const top = (_: number, u: number) => Math.max(muurY(u), padY(u) + 0.02);
  legWand(bak, langsWater(NOORD_U, ZUID_U, kade), 'baksteen', DIEP_Y, top, -1);
  legBand(bak, lijn(NOORD_U, MUUR_VAN_U, muurV), lijn(NOORD_U, MUUR_VAN_U, kade), 'beton', (_, u) => padY(u) + 0.02);
  legBand(bak, lijn(MUUR_VAN_U, ZUID_U, muurV), lijn(MUUR_VAN_U, ZUID_U, kade), 'baksteen', top);
  legWand(bak, langsWater(MUUR_VAN_U, ZUID_U, muurV), 'baksteen', (_, u) => padY(u) - 0.1, top, 1);
}

/** Muren aan de kant van het station en de gebouwen. */
function legLandkant(bak: Bak) {
  const [open, dicht] = [KEERMUUR.slice(0, 5), KEERMUUR.slice(4)];
  legWand(bak, open, 'baksteen', voetY, 0.02, -1);
  legWand(bak, dicht, 'baksteen', voetY, DEK_Y, -1);
  legWand(bak, STALLINGWAND, 'golfplaat', voetY, DEK_Y, -1);
  legWand(bak, GEBOUW_NOORD, 'baksteen', voetY, DEK_Y, -1);
  legWand(bak, TRAP.gebouw, 'baksteen', voetY, 0.02, -1);
  legWand(bak, GEBOUW_ZUID, 'baksteen', voetY, 0.02, -1);
}

/** Onderkant van de bruggen en van de strook ertussen, met de zijkanten eromheen. */
function legDek(bak: Bak) {
  const { noord, midden, zuid } = DEKRANDEN;
  const omtrek: Punt[] = [
    ...KEERMUUR.slice(4), ...STALLINGWAND.slice(1), ...MOND.slice(1), ...GEBOUW_NOORD.slice(1), ...[...zuid].reverse(),
    ...langsWater(79, 65.95, kade), ...[...midden].reverse().slice(1, -1), ...langsWater(23.8, 10.7, kade),
  ];
  legHelling(bak, vakken(omtrek, [0, 100]), 'beton', DEK_Y, true);
  for (const rand of [noord, midden, zuid]) legWand(bak, rand, 'beton', DEK_Y, 0.03, -1);
  for (const [van, tot] of [[10.7, 23.8], [65.95, 79]] as const) legWand(bak, langsWater(van, tot, kade), 'beton', DEK_Y, -0.09, -1);
}

/** Een hek van een lijn punten: bovenregel, staanders, en spijlen of drie buizen ertussen. */
function legHek(bak: Bak, lijn: readonly Punt[], y: (u: number) => number, soort: 'spijlen' | 'buizen') {
  const punten = verdeelLijn(lijn);
  const plek = ([v, u]: Punt, op: number): Plek => [v, y(u) + op, u];
  punten.slice(1).forEach((b, i) => {
    const a = punten[i]!;
    legBalk(bak, plek(a, 1.02), plek(b, 1.02), [0.06, 0.05], 'chroom');
    if (soort === 'buizen') for (const op of [0.3, 0.65]) legBalk(bak, plek(a, op), plek(b, op), [0.035, 0.035], 'chroom');
  });
  const zijden = soort === 'spijlen' ? ([1, -1] as const) : [];
  for (const kant of zijden) legWand(bak, punten, 'spijlen', (_, u) => y(u) + 0.06, (_, u) => y(u) + 1, kant);
  for (const { v, u } of opLijn(punten, 2)) legBalk(bak, plek([v, u], 0), plek([v, u], 1.02), [0.05, 0.05], 'chroom');
}

/** Waar de hekken staan; ook om te weten waar je niet doorheen loopt. */
export const HEKKEN = {
  station: naast([[20.6, DIEP_GENOEG_U], ...KEERMUUR.slice(2, 5)], 0.3),
  water: langsWater(NOORD_U, HEK_TOT_U, (u) => waterV(u) - 0.12),
};

/** Hoe donker het onder het dek is: 0 is buiten. */
function schemer(v: number, y: number, u: number): number {
  if (y > DEK_Y + 0.05 || u < 8 || u > 95 || v > waterV(u) + 1 || KADEGATEN.some((gat) => ligtIn([v, u], gat))) return 0;
  const ver = Math.min(...KADEGATEN.flatMap((gat) => gat.map((a, i) => {
    const b = gat[(i + 1) % gat.length]!;
    const [dv, du] = [b[0] - a[0], b[1] - a[1]];
    const deel = Math.min(1, Math.max(0, ((v - a[0]) * dv + (u - a[1]) * du) / (dv * dv + du * du || 1)));
    return Math.hypot(v - a[0] - dv * deel, u - a[1] - du * deel);
  })));
  return Math.min(0.5, ver * 0.07);
}

/** Alles van klinkers, baksteen, beton en staal in één vorm: samen één tekenopdracht. */
export function maakRuwbouw(): THREE.BufferGeometry {
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  legVloeren(bak);
  legWaterkant(bak);
  legLandkant(bak);
  legDek(bak);
  legTrap(bak);
  legHek(bak, HEKKEN.station, () => 0, 'spijlen');
  legHek(bak, HEKKEN.water, padY, 'buizen');
  const { plek } = bak;
  const donker = Array.from({ length: plek.length / 3 }, (_, i) => schemer(plek[i * 3]!, plek[i * 3 + 1]!, plek[i * 3 + 2]!));
  return maakVorm(bak).setAttribute('schemer', new THREE.Float32BufferAttribute(donker, 1));
}
