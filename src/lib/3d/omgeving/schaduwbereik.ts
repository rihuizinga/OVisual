import * as THREE from 'three';

/** Zo ver om je heen zie je op straat of er schaduw ligt. Vanuit de lucht kijk je verder. */
const ZICHT_M = 120;
const EXTRA_PER_METER_HOOGTE = 2;
/** Een heel lage zon geeft schaduw tot in de volgende wijk; zo ver rekenen we niet. */
const LANGSTE_SCHADUW_M = 300;

const [plat, voet, midden] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const baan = new THREE.Line3();
const grens = new THREE.Box3();

/** Kan de schaduw van een blok vallen op de straat die je ziet? `zon` wijst naar de zon toe. */
export function valtInZicht(blok: THREE.Box3, ik: THREE.Vector3, zon: THREE.Vector3): boolean {
  const zicht = ZICHT_M + Math.max(0, ik.y) * EXTRA_PER_METER_HOOGTE;
  blok.getCenter(midden).setY(0);
  const straal = Math.hypot(blok.max.x - blok.min.x, blok.max.z - blok.min.z) / 2;
  const schuin = Math.hypot(zon.x, zon.z);
  const lengte = Math.min(LANGSTE_SCHADUW_M, (Math.max(0, blok.max.y) * schuin) / Math.max(1e-3, zon.y));
  const eind = plat.set(-zon.x, 0, -zon.z).normalize().multiplyScalar(lengte).add(midden);
  baan.set(midden, eind).closestPointToPoint(voet.set(ik.x, 0, ik.z), true, midden);
  return midden.distanceTo(voet) < zicht + straal;
}

/** De lamp die de schaduwen maakt, in de scène waar dit deel in staat. */
export function zoekZon(deel: THREE.Object3D): THREE.DirectionalLight | null {
  let top = deel;
  while (top.parent) top = top.parent;
  let zon: THREE.DirectionalLight | null = null;
  for (const kind of top.children) if (kind instanceof THREE.DirectionalLight && kind.castShadow) zon = kind;
  return zon;
}

/** Vanaf de straat zie je los dakwerk alleen van dichtbij, en zijn schaduw valt op het dak zelf. */
const DAKWERK_M = 220;
const IN_DE_LUCHT_M = 30;

/**
 * Bepaalt voor elk vak of het getekend wordt en of het meedoet aan de schaduw. `ik` staat in de meters van de scène; de vakken
 * liggen in hun eigen meters, die tijdens een rit onder je door schuiven. Daarom telt waar een vak nu echt staat.
 */
export function maakVakkiezer(groep: THREE.Object3D, isVak: (deel: THREE.Object3D) => boolean) {
  let zon: THREE.DirectionalLight | null = null;
  const kant = new THREE.Vector3();
  return (ik: THREE.Vector3) => {
    zon ??= zoekZon(groep);
    if (zon) kant.copy(zon.position).sub(zon.target.position).normalize();
    const vliegt = ik.y > IN_DE_LUCHT_M;
    groep.traverse((deel) => {
      if (!isVak(deel)) return;
      const blok = grens.copy((deel as THREE.Mesh).geometry.boundingBox!).applyMatrix4(deel.matrixWorld);
      const fijn = deel.userData.fijn === true;
      deel.visible = !fijn || vliegt || blok.distanceToPoint(ik) < DAKWERK_M;
      deel.castShadow = (!fijn || vliegt) && (!zon || valtInZicht(blok, ik, kant));
    });
  };
}
