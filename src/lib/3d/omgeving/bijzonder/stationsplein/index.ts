import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Verte } from '../../../materiaal';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis } from '../../../wereld/typen';
import { maakZoeker, ligtOp } from '../../straat/kaart/zoekGrond';
import type { Gronddeel } from '../../straat/typen';
import { maakVorm, type Bak } from './bak';
import { BRUGMIDDEN, legBruggen } from './brug';
import { kiesKades, legKade } from './kade';
import { legNaam } from './letters';
import { kiesPlein, maakPleinzoeker, naarHoek, type Plein } from './kies';
import { maakPlantmateriaal, maakPleinmateriaal } from './materiaal';
import { bouwPlanten, strooi } from './planten';
import { HOOGTE, legPlein } from './vorm';

export interface Stationsplein {
  groep: THREE.Group;
  /** Om de plantvakken loop je heen. */
  hindernissen: Hindernis[];
  /** Hier staan jonge bomen. */
  opPlein: (plek: Punt) => boolean;
  /** Hier staat al iets van ons, zoals de ligstoelen op de kade. */
  bezet: (plek: Punt) => boolean;
  /** Stukken grond die de gewone straat niet meer hoeft te tekenen: de treden van de kade en het dek van de brug. */
  weg: ReadonlySet<Gronddeel>;
  opruimen: () => void;
}

interface Opzet {
  delen: readonly Gronddeel[];
  midden: Coordinaat;
  cirkel: Verte['cirkel'];
  /** 0 is januari, standaard nu. */
  maand?: number;
}

/** Alles wat geen losse plant is, in één vorm. */
function bouwVloer(delen: readonly Gronddeel[], plein: Plein, hoek: Punt) {
  const bak: Bak = { plek: [], normaal: [], vlak: [] };
  const { kades, weg } = kiesKades(delen, hoek);
  const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
  legPlein(bak, plein);
  kades.forEach((kade, nummer) => legKade(bak, kade, nummer, (plek) => zoek(plek)?.peil === 'water'));
  legBruggen(bak, hoek);
  legNaam(bak, hoek);
  const dek = zoek([hoek[0] + BRUGMIDDEN[0], hoek[1] + BRUGMIDDEN[1]]);
  if (dek?.brug) weg.add(dek);
  return { vorm: maakVorm(bak), weg };
}

/** Het plein voor het Huis van Delft met de kade en de bruggen, over de gewone straat heen. Null op elke andere plek. */
export function maakStationsplein({ delen, midden, cirkel, maand = new Date().getMonth() }: Opzet): Stationsplein | null {
  const plein = kiesPlein(delen, midden);
  if (!plein) return null;
  const { vorm, weg } = bouwVloer(delen, plein, naarHoek(midden));
  const vloer = new THREE.Mesh(vorm, maakPleinmateriaal(cirkel));
  vloer.receiveShadow = true;
  const planten = bouwPlanten(strooi(plein.bedden, plein.platen, maand), maakPlantmateriaal(cirkel));
  return {
    groep: new THREE.Group().add(vloer, planten),
    hindernissen: [...plein.bedden, ...plein.platen].map(([vlak]) => ({ vlak: vlak!, van: 0, tot: HOOGTE.muur })),
    opPlein: maakPleinzoeker(midden),
    bezet: (plek) => [...weg].some(({ ringen }) => ligtOp(plek, ringen)),
    weg,
    opruimen() {
      planten.dispose();
      for (const { geometry, material } of [vloer, planten]) {
        geometry.dispose();
        (material as THREE.Material).dispose();
      }
    },
  };
}
