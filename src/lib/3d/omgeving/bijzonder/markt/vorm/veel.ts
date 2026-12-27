import * as THREE from 'three';

export interface Exemplaar {
  stand: THREE.Matrix4;
  /** Welke fijne vorm hierbij hoort. */
  soort?: number;
  /** Kleur in de fijne en in de eenvoudige vorm. */
  kleur?: THREE.Color;
  verfVer?: THREE.Color;
}

/** Zoveel meter loop je voordat we opnieuw kijken wat dichtbij is. */
const STAP_M = 1.5;

function vul(rij: THREE.InstancedMesh, lijst: readonly Exemplaar[], ver: boolean) {
  lijst.forEach(({ stand, kleur, verfVer }, i) => {
    rij.setMatrixAt(i, stand);
    const verf = ver ? verfVer ?? kleur : kleur;
    if (verf) rij.setColorAt(i, verf);
  });
  rij.count = lijst.length;
  rij.visible = lijst.length > 0;
  rij.instanceMatrix.needsUpdate = true;
  if (rij.instanceColor) rij.instanceColor.needsUpdate = true;
}

/**
 * Veel dezelfde dingen: vlak bij je in een fijne vorm, verder weg in een eenvoudige die ze allemaal delen.
 * Ze geven zelf geen schaduw: die van spaken en stoelpoten zie je toch niet.
 */
export function maakVeel(
  { fijn, grof, stukken, dichtbij, zichtbaar = Infinity }: {
    fijn: readonly THREE.BufferGeometry[]; grof: THREE.BufferGeometry; stukken: readonly Exemplaar[]; dichtbij: number;
    /** Verder weg is het te klein om te zien. */
    zichtbaar?: number;
  },
  materiaal: THREE.Material, voegToe: (ding: THREE.InstancedMesh) => THREE.InstancedMesh,
) {
  const maak = (vorm: THREE.BufferGeometry, lijst: readonly Exemplaar[], ver: boolean) => {
    const rij = voegToe(new THREE.InstancedMesh(vorm, materiaal, Math.max(1, lijst.length)));
    rij.castShadow = false;
    vul(rij, lijst, ver);
    rij.computeBoundingSphere();
    return rij;
  };
  const verweg = maak(grof, stukken, true);
  const soorten = fijn.map((vorm, nr) => {
    const eigen = stukken.filter(({ soort = 0 }) => soort === nr);
    return { eigen, rij: maak(vorm, eigen, false) };
  });
  const midden = new THREE.Vector2(Infinity, 0);
  return {
    /** Verdeelt opnieuw als je een eindje verder bent; `x` en `z` in de meters van de groep. */
    ververs(x: number, z: number) {
      if (Math.hypot(midden.x - x, midden.y - z) < STAP_M) return;
      midden.set(x, z);
      const afstand = ({ stand: { elements: e } }: Exemplaar) => Math.hypot(e[12]! - x, e[14]! - z);
      for (const { eigen, rij } of soorten) vul(rij, eigen.filter((stuk) => afstand(stuk) < dichtbij), false);
      vul(verweg, stukken.filter((stuk) => afstand(stuk) >= dichtbij && afstand(stuk) < zichtbaar), true);
    },
    opruimen() {
      for (const rij of [verweg, ...soorten.map((soort) => soort.rij)]) {
        rij.removeFromParent();
        rij.geometry.dispose();
        rij.dispose();
      }
    },
  };
}
export type Veel = ReturnType<typeof maakVeel>;
