import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Verte } from '../../../materiaal';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis, Zitplek } from '../../../wereld/typen';
import { maakZoeker, ligtOp } from '../../straat/kaart/zoekGrond';
import type { Spulsoort } from '../../spullen/typen';
import type { Gronddeel } from '../../straat/typen';
import { maakVorm, type Bak } from './bak';
import { BRUGMIDDEN, legBruggen } from './brug';
import { kadezitjes, kiesKades, legKade } from './kade';
import { kiesPlein, maakPleinzoeker, naarHoek, type Plein } from './kies';
import { isParkbank, kiesParkranden, legParkranden, parkhindernissen, parkzitjes } from './park';
import { maakPlantmateriaal, maakPleinmateriaal } from './materiaal';
import { bouwPlanten, strooi, type Beplanting } from './planten';
import { kiesTuin, TUINHOOGTE, tuinhindernissen, tuinzitjes, TUINPLANTEN, type Tuin } from '../oudstation/tuin';
import { tuinligging, type Tuinligging } from '../oudstation/ligging';
import { tuinbolling } from '../oudstation/opgang';
import { legTuin } from '../oudstation/legTuin';
import {
  isVoorpleinbank, legVoorplein, maakVoorplein, PLANTENBAK, voorpleinhindernissen, voorpleinzitjes,
} from '../oudstation/voorplein';
import { HOOGTE, legPlein } from './vorm';

export interface Stationsplein {
  groep: THREE.Group;
  /** Om de plantvakken loop je heen. */
  hindernissen: Hindernis[];
  /** Op de houten randen in de tuin, en aan het water. */
  zitplekken: Zitplek[];
  /** Hier staan jonge bomen. */
  opPlein: (plek: Punt) => boolean;
  /** Hier staat al iets van ons, zoals de ligstoelen op de kade. */
  bezet: (plek: Punt, soort: Spulsoort) => boolean;
  /** Stukken grond die de gewone straat niet meer hoeft te tekenen: de treden van de kade en het dek van de brug. */
  weg: ReadonlySet<Gronddeel>;
  /** Hoeveel meter de grond hier boven de gewone straat ligt, zoals in de tuin van het oude station. */
  bolling: (x: number, z: number) => number;
  opruimen: () => void;
}

interface Opzet {
  delen: readonly Gronddeel[];
  midden: Coordinaat;
  cirkel: Verte['cirkel'];
  /** 0 is januari, standaard nu. */
  maand?: number;
  ligging?: Tuinligging;
}

/** Op de kaart staan veel dunne boompjes in de tuin; op foto's vallen er maar een paar op. Eén op de vier blijft, steeds dezelfde. */
const magBoom = ([x, z]: Punt) => Math.abs(Math.round(x * 3.1 + z * 7.7)) % 4 === 0;

/** In een bak staan ze dicht op elkaar en groeien ze over de rand. */
const BAKPLANTEN: Beplanting = { ...TUINPLANTEN, perM2: 9, hoger: 1.1, rand: undefined };

/** Alles wat geen losse plant is, in één vorm. */
function bouwVloer(delen: readonly Gronddeel[], plein: Plein, tuin: Tuin | null, hoek: Punt, ligging: Tuinligging) {
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  const { kades, weg } = kiesKades(delen, hoek);
  const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
  legPlein(bak, plein);
  kades.forEach((kade) => legKade(bak, kade, (plek) => zoek(plek)?.peil === 'water'));
  legBruggen(bak, hoek);
  const park = kiesParkranden(delen, hoek);
  legParkranden(bak, park, hoek);
  const dek = zoek([hoek[0] + BRUGMIDDEN[0], hoek[1] + BRUGMIDDEN[1]]);
  if (dek?.brug) weg.add(dek);
  // Hier staat al iets van ons; in de tuin zelf mogen bomen en prullenbakken blijven.
  const eigen = [...weg];
  if (tuin) legTuin(bak, tuin, ligging);
  const voorplein = tuin && maakVoorplein(tuin.hoek);
  if (voorplein) legVoorplein(bak, voorplein);
  if (tuin) for (const deel of [...tuin.grind, ...tuin.natuursteen]) weg.add(deel);
  const zitplekken = [
    ...kadezitjes(kades), ...(tuin ? tuinzitjes(tuin, ligging.hoog) : []), ...parkzitjes(park, hoek),
    ...(voorplein ? voorpleinzitjes(voorplein) : []),
  ];
  const randen = [...parkhindernissen(park), ...(voorplein ? voorpleinhindernissen(voorplein) : [])];
  return { vorm: maakVorm(bak), weg, eigen, zitplekken, voorplein, randen };
}

/** Het plein voor het Huis van Delft met de kade en de bruggen, over de gewone straat heen. Null op elke andere plek. */
export function maakStationsplein(opzet: Opzet): Stationsplein | null {
  const { delen, midden, cirkel, maand = new Date().getMonth(), ligging = tuinligging(opzet.midden) } = opzet;
  const plein = kiesPlein(delen, midden);
  if (!plein) return null;
  const tuin = kiesTuin(delen, midden);
  const { vorm, weg, eigen, zitplekken, voorplein, randen } = bouwVloer(delen, plein, tuin, naarHoek(midden), ligging);
  const vloer = new THREE.Mesh(vorm, maakPleinmateriaal(cirkel));
  vloer.receiveShadow = true;
  const plantstof = maakPlantmateriaal(cirkel);
  const planten = [bouwPlanten(strooi(plein.bedden, plein.platen, maand), plantstof, () => HOOGTE.grond)];
  const tuingrond = () => ligging.hoog + TUINHOOGTE.grond;
  if (tuin) planten.push(bouwPlanten(strooi(tuin.bedden, tuin.koepels, maand, TUINPLANTEN), plantstof, tuingrond));
  if (voorplein) planten.push(bouwPlanten(strooi(voorplein.bedden, [], maand, BAKPLANTEN), plantstof, () => PLANTENBAK.grond));
  const opPlein = maakPleinzoeker(midden);
  return {
    groep: new THREE.Group().add(vloer, ...planten.map(({ groep }) => groep)),
    hindernissen: [
      ...[...plein.bedden, ...plein.platen].map(([vlak]) => ({ vlak: vlak!, van: 0, tot: HOOGTE.muur })),
      ...(tuin ? tuinhindernissen(tuin, ligging.hoog) : []),
      ...randen,
    ],
    opPlein: (plek) => opPlein(plek) || !!tuin?.inTuin(plek),
    bezet: (plek, soort) => eigen.some(({ ringen }) => ligtOp(plek, ringen))
      || (soort === 'bank' && (isParkbank(plek, naarHoek(midden)) || (!!voorplein && isVoorpleinbank(voorplein, plek))))
      || (!!tuin?.inTuin(plek) && (soort === 'bank' || (soort === 'boom' && !magBoom(plek)))),
    zitplekken,
    weg,
    bolling: tuin ? tuinbolling(tuin, ligging) : () => 0,
    opruimen() {
      planten.forEach((soort) => soort.opruimen());
      plantstof.dispose();
      vloer.geometry.dispose();
      vloer.material.dispose();
    },
  };
}
