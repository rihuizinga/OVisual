import * as THREE from 'three';

const aangesloten = new WeakSet<THREE.Object3D>();

/**
 * Laat een ding weg uit het beeld zonder het onzichtbaar te maken: zijn schaduw blijft, en wie er verder over gaat merkt er niets van.
 * De vorm mag gedeeld zijn, want het bereik staat alleen tijdens het tekenen van dit ene ding op nul.
 */
export function laatSchuilgaan(ding: THREE.Mesh, schuil: boolean) {
  ding.userData.schuil = schuil;
  if (!schuil || aangesloten.has(ding)) return;
  aangesloten.add(ding);
  const [vooraf, achteraf] = [ding.onBeforeRender, ding.onAfterRender];
  let oud: { start: number; count: number } | null = null;
  ding.onBeforeRender = (...alles) => {
    vooraf.apply(ding, alles);
    if (!ding.userData.schuil) return;
    oud = { ...ding.geometry.drawRange };
    ding.geometry.setDrawRange(0, 0);
  };
  ding.onAfterRender = (...alles) => {
    if (oud) ding.geometry.setDrawRange(oud.start, oud.count);
    oud = null;
    achteraf.apply(ding, alles);
  };
}

const grenzen = new WeakMap<THREE.Mesh, THREE.Box3>();

/** De grens van een nagebouwd ding in zijn eigen meters. Null als de hoekpunten al weg zijn en niemand hem heeft uitgerekend. */
export function grensVan(ding: THREE.Mesh): THREE.Box3 | null {
  const bekend = grenzen.get(ding);
  if (bekend) return bekend;
  const drager = ding instanceof THREE.InstancedMesh ? ding : ding.geometry;
  if (!ding.geometry.boundingBox && ding.geometry.getAttribute('position')?.array.length === 0) return null;
  if (!drager.boundingBox) drager.computeBoundingBox();
  const grens = drager.boundingBox!;
  // Een reeks die nog leeg is, krijgt straks pas zijn plekken.
  if (!grens.isEmpty()) grenzen.set(ding, grens);
  return grens.isEmpty() ? null : grens;
}
