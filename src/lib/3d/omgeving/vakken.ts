import * as THREE from 'three';

/** Zoveel vakken gaan er ongeveer van het midden van een tegel naar de rand. */
const VAKKEN_PER_STRAAL = 3;
const VAKNAAM = 'vak';

interface Vak {
  materiaal: number;
  hoeken: number[];
  doos: THREE.Box3;
}

/** Verdeelt de driehoeken van een tegel over vierkante vakken. Elke driehoek hoort bij precies één vak, met één materiaal. */
export function verdeelInVakken(vorm: THREE.BufferGeometry): Vak[] {
  const { index } = vorm;
  if (!index) return [];
  const plek = vorm.getAttribute('position');
  vorm.computeBoundingSphere();
  const maat = Math.max(1, vorm.boundingSphere!.radius / VAKKEN_PER_STRAAL);
  const groepen = vorm.groups.length > 0 ? vorm.groups : [{ start: 0, count: index.count, materialIndex: 0 }];
  const vakken = new Map<string, Vak>();
  const punt = new THREE.Vector3();
  for (const { start, count, materialIndex: materiaal = 0 } of groepen) {
    for (let i = start; i < start + count; i += 3) {
      const eerste = index.getX(i);
      const naam = `${materiaal}/${Math.floor(plek.getX(eerste) / maat)}/${Math.floor(plek.getZ(eerste) / maat)}`;
      let vak = vakken.get(naam);
      if (!vak) vakken.set(naam, vak = { materiaal, hoeken: [], doos: new THREE.Box3() });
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
function maakVak(tegel: THREE.Mesh, { materiaal, hoeken, doos }: Vak): THREE.Mesh {
  const vorm = new THREE.BufferGeometry();
  for (const [naam, rij] of Object.entries(tegel.geometry.attributes)) vorm.setAttribute(naam, rij);
  vorm.setIndex(new THREE.BufferAttribute(Uint32Array.from(hoeken), 1));
  vorm.boundingBox = doos;
  vorm.boundingSphere = doos.getBoundingSphere(new THREE.Sphere());
  const vak = new THREE.Mesh(vorm, Array.isArray(tegel.material) ? tegel.material[materiaal] : tegel.material);
  vak.name = VAKNAAM;
  vak.matrixAutoUpdate = false;
  vak.castShadow = vak.receiveShadow = true;
  return vak;
}

/**
 * Knipt een tegel in vakken. Een tegel is honderden meters breed: in één stuk wordt hij helemaal getekend, ook in de
 * schaduw, als er maar een hoekje van te zien is. De tegel zelf tekent daarna niets meer. Mag opnieuw na een nieuwe vorm.
 */
export function knipInVakken(tegel: THREE.Mesh) {
  for (const oud of tegel.children.filter(({ name }) => name === VAKNAAM)) {
    tegel.remove(oud);
    (oud as THREE.Mesh).geometry.dispose();
  }
  const vakken = verdeelInVakken(tegel.geometry).map((vak) => maakVak(tegel, vak));
  if (vakken.length === 0) return;
  tegel.add(...vakken);
  tegel.geometry.setDrawRange(0, 0);
  tegel.castShadow = false;
  const ruimOp = () => {
    tegel.geometry.removeEventListener('dispose', ruimOp);
    vakken.forEach(({ geometry }) => geometry.dispose());
  };
  tegel.geometry.addEventListener('dispose', ruimOp);
}
