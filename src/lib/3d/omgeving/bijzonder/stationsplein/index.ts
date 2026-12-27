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
import { maakPlantmateriaal, maakPleinmateriaal } from './materiaal';
import { bouwPlanten, strooi } from './planten';
import { kiesTuin, TUIN_HOOG_M, TUINHOOGTE, tuinhindernissen, tuinzitjes, TUINPLANTEN, type Tuin } from '../oudstation/tuin';
import { tuinbolling } from '../oudstation/opgang';
import { legTuin } from '../oudstation/legTuin';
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
}

/** Op de kaart staan veel dunne boompjes in de tuin; op foto's vallen er maar een paar op. Eén op de vier blijft, steeds dezelfde. */
const magBoom = ([x, z]: Punt) => Math.abs(Math.round(x * 3.1 + z * 7.7)) % 4 === 0;

/** Alles wat geen losse plant is, in één vorm. */
function bouwVloer(delen: readonly Gronddeel[], plein: Plein, tuin: Tuin | null, hoek: Punt) {
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  const { kades, weg } = kiesKades(delen, hoek);
  const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
  legPlein(bak, plein);
  kades.forEach((kade) => legKade(bak, kade, (plek) => zoek(plek)?.peil === 'water'));
  legBruggen(bak, hoek);
  const dek = zoek([hoek[0] + BRUGMIDDEN[0], hoek[1] + BRUGMIDDEN[1]]);
  if (dek?.brug) weg.add(dek);
  // Hier staat al iets van ons; in de tuin zelf mogen bomen en prullenbakken blijven.
  const eigen = [...weg];
  if (tuin) legTuin(bak, tuin);
  if (tuin) for (const deel of [...tuin.grind, ...tuin.natuursteen]) weg.add(deel);
  return { vorm: maakVorm(bak), weg, eigen, zitplekken: [...kadezitjes(kades), ...(tuin ? tuinzitjes(tuin) : [])] };
}

/** Het plein voor het Huis van Delft met de kade en de bruggen, over de gewone straat heen. Null op elke andere plek. */
export function maakStationsplein({ delen, midden, cirkel, maand = new Date().getMonth() }: Opzet): Stationsplein | null {
  const plein = kiesPlein(delen, midden);
  if (!plein) return null;
  const tuin = kiesTuin(delen, midden);
  const { vorm, weg, eigen, zitplekken } = bouwVloer(delen, plein, tuin, naarHoek(midden));
  const vloer = new THREE.Mesh(vorm, maakPleinmateriaal(cirkel));
  vloer.receiveShadow = true;
  const plantstof = maakPlantmateriaal(cirkel);
  const planten = [bouwPlanten(strooi(plein.bedden, plein.platen, maand), plantstof, () => HOOGTE.grond)];
  const tuingrond = () => TUIN_HOOG_M + TUINHOOGTE.grond;
  if (tuin) planten.push(bouwPlanten(strooi(tuin.bedden, tuin.koepels, maand, TUINPLANTEN), plantstof, tuingrond));
  const opPlein = maakPleinzoeker(midden);
  return {
    groep: new THREE.Group().add(vloer, ...planten.map(({ groep }) => groep)),
    hindernissen: [
      ...[...plein.bedden, ...plein.platen].map(([vlak]) => ({ vlak: vlak!, van: 0, tot: HOOGTE.muur })),
      ...(tuin ? tuinhindernissen(tuin) : []),
    ],
    opPlein: (plek) => opPlein(plek) || !!tuin?.inTuin(plek),
    bezet: (plek, soort) => eigen.some(({ ringen }) => ligtOp(plek, ringen))
      || (!!tuin?.inTuin(plek) && (soort === 'bank' || (soort === 'boom' && !magBoom(plek)))),
    zitplekken,
    weg,
    bolling: tuin ? tuinbolling(tuin) : () => 0,
    opruimen() {
      planten.forEach((soort) => soort.opruimen());
      plantstof.dispose();
      vloer.geometry.dispose();
      vloer.material.dispose();
    },
  };
}
