import * as THREE from 'three';

/** Zoveel driehoeken zitten er ongeveer in een vak. Minder per vak tekent minder, maar kost meer losse opdrachten. */
const PER_VAK = 5000;
const VAKNAAM = 'vak';

export const isVak = ({ name }: THREE.Object3D) => name === VAKNAAM;

interface Vak {
  materiaal: number;
  /** Alleen los dakwerk, zoals schoorstenen en installaties. */
  fijn: boolean;
  hoeken: number[];
  doos: THREE.Box3;
}

/** Los dakwerk heeft geen echte rand; de bouwer zet er overal dezelfde kleine maat neer. */
const LOS = 0.02;
const isLosDakwerk = (zijden: THREE.BufferAttribute | undefined, hoek: number) =>
  !!zijden && Math.abs(zijden.getX(hoek) - LOS) < 1e-6 && Math.abs(zijden.getY(hoek) - LOS) < 1e-6;

/** Verdeelt de driehoeken van een tegel over vierkante vakken. Elke driehoek hoort bij precies één vak, met één materiaal. */
export function verdeelInVakken(vorm: THREE.BufferGeometry, perVak = PER_VAK): Vak[] {
  const { index } = vorm;
  if (!index) return [];
  const plek = vorm.getAttribute('position');
  const zijden = vorm.getAttribute('zijden') as THREE.BufferAttribute | undefined;
  vorm.computeBoundingSphere();
  const { radius: straal, center } = vorm.boundingSphere!;
  const naastElkaar = Math.max(1, Math.round(Math.sqrt(index.count / 3 / perVak)));
  const maat = Math.max(1, (straal * 2) / naastElkaar);
  const [beginX, beginZ] = [center.x - straal, center.z - straal];
  const groepen = vorm.groups.length > 0 ? vorm.groups : [{ start: 0, count: index.count, materialIndex: 0 }];
  const vakken = new Map<string, Vak>();
  const punt = new THREE.Vector3();
  for (const { start, count, materialIndex: materiaal = 0 } of groepen) {
    for (let i = start; i < start + count; i += 3) {
      const eerste = index.getX(i);
      const fijn = isLosDakwerk(zijden, eerste);
      const [rij, kolom] = [(plek.getX(eerste) - beginX) / maat, (plek.getZ(eerste) - beginZ) / maat];
      const naam = [materiaal, fijn, Math.floor(rij), Math.floor(kolom)].join('/');
      let vak = vakken.get(naam);
      if (!vak) vakken.set(naam, vak = { materiaal, fijn, hoeken: [], doos: new THREE.Box3() });
      for (let k = 0; k < 3; k++) {
        const hoek = index.getX(i + k);
        vak.hoeken.push(hoek);
        vak.doos.expandByPoint(punt.fromBufferAttribute(plek, hoek));
      }
    }
  }
  return [...vakken.values()];
}

/** Het vak leent de gegevens van de tegel en heeft een eigen grens, zodat three.js het kan overslaan. */
function maakVak(tegel: THREE.Mesh, { materiaal, fijn, hoeken, doos }: Vak): THREE.Mesh {
  const vorm = new THREE.BufferGeometry();
  for (const [naam, rij] of Object.entries(tegel.geometry.attributes)) vorm.setAttribute(naam, rij);
  vorm.setIndex(new THREE.BufferAttribute(Uint32Array.from(hoeken), 1));
  vorm.boundingBox = doos;
  vorm.boundingSphere = doos.getBoundingSphere(new THREE.Sphere());
  const vak = new THREE.Mesh(vorm, Array.isArray(tegel.material) ? tegel.material[materiaal] : tegel.material);
  vak.name = VAKNAAM;
  vak.userData.fijn = fijn;
  vak.matrixAutoUpdate = false;
  vak.castShadow = vak.receiveShadow = true;
  return vak;
}

/**
 * Knipt een tegel in vakken. Een tegel is honderden meters breed: in één stuk wordt hij helemaal getekend, ook in de
 * schaduw, als er maar een hoekje van te zien is. De tegel zelf tekent daarna niets meer. Mag opnieuw na een nieuwe vorm.
 */
export function knipInVakken(tegel: THREE.Mesh, perVak = PER_VAK) {
  for (const oud of tegel.children.filter(isVak)) {
    tegel.remove(oud);
    (oud as THREE.Mesh).geometry.dispose();
  }
  const vakken = verdeelInVakken(tegel.geometry, perVak).map((vak) => maakVak(tegel, vak));
  if (vakken.length === 0) return;
  tegel.add(...vakken);
  // De tegelgroep geeft zijn plek alleen door als hij zelf verschuift. Zonder dit staan nieuwe vakken op hun ruwe hoogte in de lucht.
  tegel.updateMatrixWorld(true);
  tegel.geometry.setDrawRange(0, 0);
  tegel.castShadow = false;
  const ruimOp = () => {
    tegel.geometry.removeEventListener('dispose', ruimOp);
    vakken.forEach(({ geometry }) => geometry.dispose());
  };
  tegel.geometry.addEventListener('dispose', ruimOp);
}
