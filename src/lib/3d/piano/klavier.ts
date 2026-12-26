import * as THREE from 'three';
import { zacht, doos, type Vorm } from '../station/basis/vormen';
import { isZwart, MAAT, TOETSEN, toetsX, WITTE, ZWARTE } from './maten';

/** Zo ver zakt de voorkant van een toets. */
const DIEP_M = 0.0105;
/** Een toets gaat vlug omlaag en iets trager omhoog, in delen per seconde. */
const [OMLAAG, OMHOOG] = [28, 14];
/** Van verder weg zie je de toetsen niet meer bewegen, en nog later helemaal niet. */
const ZICHT_M = 30;
const [GEWOON, LICHT] = [new THREE.Color(1, 1, 1), new THREE.Color('#ffc21a')];
const matrix = new THREE.Matrix4();

const vormVan = (zwart: boolean): Vorm =>
  zwart
    ? zacht([0.0105, 0.024, MAAT.zwartLang], [0, MAAT.zwartHoog - 0.024, MAAT.zwartLang / 2], { kleur: '#141416', ruw: 0.35 }, 0.003)
    : doos([MAAT.witBreed - 0.0012, 0.02, MAAT.witLang], [0, -0.02, MAAT.witLang / 2], { kleur: '#f2eee2', ruw: 0.3 });

function maakRij(toetsen: readonly number[], materiaal: THREE.Material) {
  const rij = new THREE.InstancedMesh(vormVan(isZwart(toetsen[0]!)), materiaal, toetsen.length);
  rij.receiveShadow = true;
  rij.frustumCulled = false;
  toetsen.forEach((_, i) => rij.setColorAt(i, GEWOON));
  return rij;
}

export interface Klavier {
  groep: THREE.Group;
  /** Welke toetsen ingedrukt zijn, en welke oplichten. */
  zet: (diep: ReadonlySet<number>, licht: ReadonlySet<number>) => void;
  /** `ver` is hoe ver de kijker weg is, in meters. */
  ververs: (sec: number, ver: number) => void;
  /** Hoe ver een toets nu omlaag is, van 0 tot 1. */
  stand: (toets: number) => number;
}

/** Alle 88 toetsen in twee tekenopdrachten: een voor de witte, een voor de zwarte. */
export function maakKlavier(materiaal: THREE.Material): Klavier {
  const groep = new THREE.Group();
  const rijen = [WITTE, ZWARTE].map((toetsen) => ({ toetsen, mesh: maakRij(toetsen, materiaal) }));
  const nu = new Map(TOETSEN.map((toets) => [toets, 0]));
  let [diep, licht]: [ReadonlySet<number>, ReadonlySet<number>] = [new Set(), new Set()];
  let lichtNieuw = false;
  rijen.forEach(({ mesh }) => groep.add(mesh));

  function leg(mesh: THREE.InstancedMesh, i: number, toets: number) {
    const hoek = Math.asin((nu.get(toets)! * DIEP_M) / MAAT.witLang);
    mesh.setMatrixAt(i, matrix.makeRotationX(hoek).setPosition(toetsX(toets), MAAT.toets, MAAT.scharnier));
    mesh.instanceMatrix.needsUpdate = true;
  }
  rijen.forEach(({ toetsen, mesh }) => toetsen.forEach((toets, i) => leg(mesh, i, toets)));

  function kleur() {
    lichtNieuw = false;
    for (const { toetsen, mesh } of rijen) {
      toetsen.forEach((toets, i) => mesh.setColorAt(i, licht.has(toets) ? LICHT : GEWOON));
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  return {
    groep,
    zet: (nieuwDiep, nieuwLicht) => void ([diep, licht, lichtNieuw] = [nieuwDiep, nieuwLicht, true]),
    ververs(sec, ver) {
      groep.visible = ver < ZICHT_M;
      if (!groep.visible) return;
      if (lichtNieuw) kleur();
      for (const { toetsen, mesh } of rijen) {
        toetsen.forEach((toets, i) => {
          const [was, doel] = [nu.get(toets)!, diep.has(toets) ? 1 : 0];
          if (was === doel) return;
          nu.set(toets, doel ? Math.min(1, was + sec * OMLAAG) : Math.max(0, was - sec * OMHOOG));
          leg(mesh, i, toets);
        });
      }
    },
    stand: (toets) => nu.get(toets) ?? 0,
  };
}
