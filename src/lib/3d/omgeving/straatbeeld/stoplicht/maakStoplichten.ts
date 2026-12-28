import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { metDoorkijk } from '../../../materiaal/doorkijk';
import { maakProjectie } from '../../../spoor/wereld';
import type { Plaats } from '../../../wereld/typen';
import type { Lichtsoort, Stoplicht } from '../typen';
import { kleurOp, type Lichtkleur } from './fase';
import { GLAS_M, LICHTMATEN, stoplichtvorm } from './vorm';

/** Een stoplicht op zijn plek in de wereld, in meters rond het station. */
export interface Lichtplek {
  x: number;
  z: number;
  /** Waar de voorkant heen kijkt, in radialen: 0 is noord, met de klok mee. */
  hoek: number;
  soort: Lichtsoort;
  kruising: number;
  beurt: 0 | 1;
}

/** Verder weg is een lamp nog maar een paar beeldpunten groot. */
const ZICHT_M = 160;
/** Volle kleuren: nog feller en het beeld maakt er wit van. */
const LAMP: Record<Lichtkleur, THREE.Color> = {
  rood: new THREE.Color('#ff1408'), geel: new THREE.Color('#ff9d00'), groen: new THREE.Color('#00d96c'),
};
const OMHOOG = new THREE.Vector3(0, 1, 0);

export function lichtplekken(lichten: readonly Stoplicht[], midden: Coordinaat): Lichtplek[] {
  const naar = maakProjectie(midden);
  return lichten.map(([lat, lng, kijktNaar, soort, kruising, beurt]) => {
    const [x, z] = naar([lat, lng]);
    return { x, z, hoek: (kijktNaar * Math.PI) / 180, soort, kruising, beurt };
  });
}

/** Alle stoplichten van één soort: de palen in één tekenopdracht en de lampen die branden in nog één. */
function maakSoort(soort: Lichtsoort, plekken: readonly Lichtplek[], lak: THREE.Material, gloed: THREE.Material) {
  const { straal, lampen } = LICHTMATEN[soort];
  const palen = new THREE.InstancedMesh(stoplichtvorm(soort), lak, plekken.length);
  const branden = new THREE.InstancedMesh(new THREE.CircleGeometry(straal * 0.94, 14), gloed, plekken.length);
  palen.castShadow = true;
  // Welke er te zien zijn wisselt; dan klopt een vaste grens om het geheel niet.
  palen.frustumCulled = branden.frustumCulled = false;
  const [stand, op] = [new THREE.Matrix4(), new THREE.Matrix4()];
  let dichtbij: readonly Lichtplek[] = [];
  let kleuren = '';
  return {
    delen: [palen, branden],
    kies({ x, y, z }: Plaats) {
      dichtbij = plekken.filter((plek) => Math.hypot(plek.x - x, y, plek.z - z) < ZICHT_M);
      dichtbij.forEach((plek, i) =>
        palen.setMatrixAt(i, stand.makeRotationAxis(OMHOOG, Math.PI - plek.hoek).setPosition(plek.x, 0, plek.z)));
      palen.count = branden.count = dichtbij.length;
      palen.visible = branden.visible = dichtbij.length > 0;
      palen.instanceMatrix.needsUpdate = true;
      kleuren = '';
    },
    brand(sec: number) {
      const nu = dichtbij.map((plek) => kleurOp(plek, sec));
      if (nu.join() === kleuren) return;
      kleuren = nu.join();
      nu.forEach((kleur, i) => {
        palen.getMatrixAt(i, stand);
        branden.setMatrixAt(i, stand.multiply(op.makeTranslation(0, lampen[kleur]!, GLAS_M)));
        branden.setColorAt(i, LAMP[kleur]);
      });
      branden.instanceMatrix.needsUpdate = true;
      if (branden.instanceColor) branden.instanceColor.needsUpdate = true;
    },
  };
}

/** De stoplichten van een stad. `klok` geeft de tijd in seconden, dezelfde waar het verkeer naar kijkt. */
export function maakStoplichten(plekken: readonly Lichtplek[], klok: () => number) {
  const groep = Object.assign(new THREE.Group(), { name: 'stoplichten' });
  const lak = metDoorkijk(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }));
  const gloed = metDoorkijk(new THREE.MeshBasicMaterial());
  const soorten = (['auto', 'voet'] as const).flatMap((soort) => {
    const mijn = plekken.filter((plek) => plek.soort === soort);
    return mijn.length > 0 ? [maakSoort(soort, mijn, lak, gloed)] : [];
  });
  for (const { delen } of soorten) groep.add(...delen);
  return {
    groep,
    /** Als de camera verder is: welke stoplichten staan in de buurt? */
    kies: (camera: Plaats) => soorten.forEach((een) => een.kies(camera)),
    /** Elk beeld; kost niets zolang er geen licht verspringt. */
    brand: () => soorten.forEach((een) => een.brand(klok())),
    opruimen() {
      for (const deel of soorten.flatMap(({ delen }) => delen)) {
        deel.geometry.dispose();
        deel.dispose();
      }
      lak.dispose();
      gloed.dispose();
      groep.clear();
    },
  };
}
