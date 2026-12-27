import * as THREE from 'three';

/**
 * In één vorm liggen de driehoeken in vier lagen achter elkaar. `ver` zie je alleen van een afstand en `klein` alleen van dichtbij;
 * `groot` altijd. `midden` is een beeld dat van heel dichtbij plaatsmaakt voor een fijner beeld.
 */
export const LAGEN = ['ver', 'groot', 'klein', 'midden'] as const;
export type Laag = (typeof LAGEN)[number];
export type Blik = 'ver' | 'dichtbij' | 'vlakbij';

export type Aantallen = Readonly<Record<Laag, number>>;

/** Zet welk stuk van de driehoeken je ziet. */
function kies(vorm: THREE.BufferGeometry, blik: Blik) {
  const { ver, groot, klein, midden } = vorm.userData.lagen as Aantallen;
  if (blik === 'ver') vorm.setDrawRange(0, ver + groot);
  else vorm.setDrawRange(ver, groot + klein + (blik === 'dichtbij' ? midden : 0));
}

/** Onthoudt de lagen bij de vorm; los gebruikt laat hij alles van dichtbij zien. */
export function legLagen(vorm: THREE.BufferGeometry, aantallen: Aantallen) {
  vorm.userData.lagen = aantallen;
  kies(vorm, 'dichtbij');
}

/** Kiest per beeld de lagen. De schaduw gebruikt altijd de eenvoudige lagen. */
export function toonLagen(ding: THREE.Mesh, blik: Blik) {
  kies(ding.geometry, blik);
  ding.onBeforeShadow = () => kies(ding.geometry, 'ver');
  ding.onAfterShadow = () => kies(ding.geometry, blik);
}

/** Dit ding zie je niet, maar het geeft wel schaduw: een goedkope vervanger voor een fijn gebouw op dezelfde plek. */
export function alleenSchaduw(ding: THREE.Mesh, aan: boolean) {
  const toon = (zien: boolean) => (zien ? kies(ding.geometry, 'dichtbij') : ding.geometry.setDrawRange(0, -1));
  toon(!aan);
  ding.onBeforeShadow = () => toon(true);
  ding.onAfterShadow = () => toon(!aan);
}

const [inBeeld, naarBeeld] = [new THREE.Frustum(), new THREE.Matrix4()];

/**
 * Slaat het tekenen over als het ding helemaal buiten beeld ligt. Three.js kijkt naar een bol eromheen, en in de bol om een kerk sta je
 * al gauw zelf; een doos past veel beter.
 */
export function tekenAlleenInBeeld(ding: THREE.Mesh) {
  const vorm = ding.geometry;
  vorm.computeBoundingBox();
  let bereik = { start: 0, count: 0 };
  ding.onBeforeRender = (_, __, camera) => {
    bereik = { ...vorm.drawRange };
    naarBeeld.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(ding.matrixWorld);
    inBeeld.setFromProjectionMatrix(naarBeeld);
    if (!inBeeld.intersectsBox(vorm.boundingBox!)) vorm.setDrawRange(0, -1);
  };
  ding.onAfterRender = () => vorm.setDrawRange(bereik.start, bereik.count);
}

/** Dichtbij of ver, met wat speling zodat het niet heen en weer springt. */
export const kiesBlik = (afstand: number, grens: number, nu: Blik): Blik =>
  (afstand < grens ? 'dichtbij' : afstand > grens * 1.15 ? 'ver' : nu);
