import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import { bouwInrichting, type Meubel } from '../../station/basis/inrichting';
import { maakLichtstand, metBinnenlicht } from '../../station/basis/binnenlicht';
import { BUITEN } from '../../station/onderdelen/buiten';
import { MEUBELS } from '../../station/onderdelen/meubels';
import { PLANTEN } from '../../station/onderdelen/planten';
import { metDoorkijk } from '../../materiaal/doorkijk';
import type { Plaats } from '../../wereld/typen';
import { maakBoomverlichting } from './boomverlichting';
import { maakBomen } from './bomen';
import { BUURTBAKKEN } from './buurtbakken';
import { maakLichtplassen } from './licht/lichtplas';
import { beperkSchaduw } from './licht/dichtbijSchaduw';
import type { Zoeker } from '../straat/kaart/zoekGrond';
import type { Golf } from '../straat/hoogte/golf';
import type { Ding } from './plaats';
import { PLEINLANTAARN } from './pleinlantaarn';
import { BUURTMODELLEN } from './stationsbuurt/modellen';

/** Dezelfde modellen als op en rond het station. */
const MODELLEN: Record<Exclude<Ding['soort'], 'boom' | 'brugfiets'>, Meubel> = {
  lantaarn: BUITEN.lantaarn, pleinlantaarn: PLEINLANTAARN, paaltje: BUITEN.paaltje, fietsenrek: BUITEN.fietsenrek,
  bank: MEUBELS.houtenBank, afvalbak: MEUBELS.afvalbak, bloembak: PLANTEN.plantenbak,
  ...BUURTMODELLEN, ...BUURTBAKKEN,
};
/** Overdag is een straatlantaarn uit. */
const LAMP_AAN = 2.4;

export interface Straatspullen {
  groep: THREE.Group;
  /** Elk beeld aanroepen; kost niets zolang je op je plek blijft. */
  ververs: (ik: Plaats) => void;
  /** 0 is dag, 1 is nacht. */
  zetLampen: (sterkte: number) => void;
  opruimen: () => void;
}

/**
 * Alles wat rond een station buiten staat: bomen in drie tekenopdrachten, al het meubilair samen in één en het lamplicht in één.
 * In de bomen van `kerst` hangen lichtjes. In hapjes, want een hele wijk bouwen zie je anders als een hapering.
 */
export function* werkStraatspullen(
  dingen: readonly Ding[], zoek: Zoeker, golf: Golf, maand = new Date().getMonth(), kerst: readonly Ding[] = [],
): Werk<Straatspullen> {
  const lak = metDoorkijk(metBinnenlicht(
    new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide }),
    maakLichtstand(), { lak: true },
  ));
  const bomen = maakBomen(dingen.filter(({ soort }) => soort === 'boom'), maand);
  yield;
  const lichtjes = maakBoomverlichting(kerst);
  const licht = maakLichtplassen(dingen.filter(({ soort }) => soort.endsWith('lantaarn') || soort === 'lichtmast'), zoek, golf);
  yield;
  const plaatsingen = dingen.flatMap(({ soort, ...plek }) => (soort === 'boom' || soort === 'brugfiets' ? [] : [{ naam: soort, ...plek }]));
  // Geen van deze modellen heeft glas.
  const meubels = yield* bouwInrichting(MODELLEN, plaatsingen, lak, lak);
  yield;
  const reeks = meubels.groep.children.find((deel) => deel instanceof THREE.BatchedMesh);
  const kiesSchaduw = reeks && beperkSchaduw(reeks, plaatsingen);
  return {
    groep: new THREE.Group().add(bomen.groep, meubels.groep, licht.plassen, ...(lichtjes ? [lichtjes.beeld] : [])),
    ververs(ik) {
      bomen.ververs(ik);
      meubels.ververs(ik);
      kiesSchaduw?.(ik);
    },
    zetLampen(sterkte) {
      lak.emissiveIntensity = sterkte * LAMP_AAN;
      licht.zetLampen(sterkte);
      if (lichtjes) lichtjes.lampen.value = sterkte;
    },
    opruimen() {
      bomen.opruimen();
      licht.opruimen();
      lichtjes?.opruimen();
      meubels.groep.traverse((deel) => deel instanceof THREE.BatchedMesh && deel.dispose());
      lak.dispose();
    },
  };
}
