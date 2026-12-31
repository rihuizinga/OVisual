import * as THREE from 'three';
import { laatSchuilgaan } from './schuil';
import { maakVerberger } from './verberg';

/** Zo ver om je heen zie je op straat of er schaduw ligt. Vanuit de lucht kijk je verder. */
const ZICHT_M = 120;
const EXTRA_PER_METER_HOOGTE = 2;
const IN_DE_LUCHT_M = 30;
/** Een heel lage zon geeft schaduw tot in de volgende wijk; zo ver rekenen we niet. */
const LANGSTE_SCHADUW_M = 300;

const [plat, voet, midden] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const baan = new THREE.Line3();
const grens = new THREE.Box3();

/** Kijkrichting op de grond; `helling` is hoeveel meter je per meter vooruit naar elke kant ziet. */
export interface Blik {
  x: number;
  z: number;
  helling: number;
}

/** Kan de schaduw van een blok vallen op de straat die je ziet? `zon` wijst naar de zon toe. */
export function valtInZicht(blok: THREE.Box3, ik: THREE.Vector3, zon: THREE.Vector3, blik: Blik | null = null): boolean {
  const zicht = ZICHT_M + Math.max(0, ik.y) * EXTRA_PER_METER_HOOGTE;
  blok.getCenter(midden).setY(0);
  const straal = Math.hypot(blok.max.x - blok.min.x, blok.max.z - blok.min.z) / 2;
  const schuin = Math.hypot(zon.x, zon.z);
  const lengte = Math.min(LANGSTE_SCHADUW_M, (Math.max(0, blok.max.y) * schuin) / Math.max(1e-3, zon.y));
  const eind = plat.set(-zon.x, 0, -zon.z).normalize().multiplyScalar(lengte).add(midden);
  baan.set(midden, eind).closestPointToPoint(voet.set(ik.x, 0, ik.z), true, midden);
  return midden.distanceTo(voet) < zicht + straal && (!blik || raaktBlik(baan, ik, straal, blik));
}

/** Loopt een schaduw ergens door wat je voor je ziet? Een schaduw is een strook: `baan`, aan elke kant `straal` breed. */
function raaktBlik({ start, end }: THREE.Line3, ik: THREE.Vector3, straal: number, { x, z, helling }: Blik): boolean {
  // Vooruit en opzij, in meters, voor allebei de uiteinden. Daartussen verandert de afstand tot de rand gelijkmatig.
  const [a, b] = [start, end].map((punt) => {
    const [dx, dz] = [punt.x - ik.x, punt.z - ik.z];
    return { voor: dx * x + dz * z, opzij: dz * x - dx * z };
  }) as [{ voor: number; opzij: number }, { voor: number; opzij: number }];
  const ruim = straal * Math.hypot(1, helling);
  const buiten = (kant: (plek: typeof a) => number) => kant(a) > ruim && kant(b) > ruim;
  return !buiten(({ voor, opzij }) => opzij - voor * helling) && !buiten(({ voor, opzij }) => -opzij - voor * helling)
    && !buiten(({ voor }) => -voor);
}

/** Je draait sneller dan de schaduw wordt bijgewerkt; daarom kijken we aan elke kant ruimer dan het beeld. */
const RUIMER = THREE.MathUtils.degToRad(20);
/** Kijk je steiler dan dit naar beneden, dan zie je ook wat achter je ligt. */
const STEIL = 0.6;

/** Waar je kijkt, vlak op de grond. Null als je vliegt of steil omlaag kijkt: dan telt alles om je heen. */
export function maakBlikrichting(camera: THREE.PerspectiveCamera): Blik | null {
  if (camera.position.y > IN_DE_LUCHT_M) return null;
  const { x, z } = camera.getWorldDirection(voet);
  const lang = Math.hypot(x, z);
  if (lang < STEIL) return null;
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect) + RUIMER;
  return { x: x / lang, z: z / lang, helling: Math.tan(Math.min(half, 1.4)) };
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

/**
 * Bepaalt voor elk vak of het getekend wordt en of het meedoet aan de schaduw. `ik` staat in de meters van de scène; de vakken
 * liggen in hun eigen meters, die tijdens een rit onder je door schuiven. Daarom telt waar een vak nu echt staat. Geeft terug of er een
 * volgend beeld nodig is om klaar te rekenen.
 */
export function maakVakkiezer(groep: THREE.Object3D, isVak: (deel: THREE.Object3D) => boolean, schaduw = true) {
  let zon: THREE.DirectionalLight | null = null;
  const kant = new THREE.Vector3();
  const verberger = maakVerberger(groep);
  return (ik: THREE.Vector3, blik: Blik | null = null) => {
    if (schaduw) zon ??= zoekZon(groep);
    if (zon) kant.copy(zon.position).sub(zon.target.position).normalize();
    const vliegt = ik.y > IN_DE_LUCHT_M;
    const bezig = verberger.kijk(ik);
    groep.traverse((deel) => {
      if (!(deel instanceof THREE.Mesh)) return;
      if (!isVak(deel)) return void laatSchuilgaan(deel, verberger.gaatSchuil(deel));
      // Een groot vak is er voor de lucht, zijn kleine delen zijn er voor op straat.
      if ((deel.userData.groot === true && !vliegt) || (deel.userData.inGroot === true && vliegt)) return void (deel.visible = false);
      const fijn = deel.userData.fijn === true;
      // Zonder zonneschaduw hoeven alleen de losse dakdetails een wereldgrens te krijgen.
      if (!schaduw && (!fijn || vliegt)) {
        deel.castShadow = false;
        deel.visible = !verberger.gaatSchuil(deel);
        return;
      }
      const blok = grens.copy(deel.geometry.boundingBox!).applyMatrix4(deel.matrixWorld);
      deel.visible = !fijn || vliegt || blok.distanceToPoint(ik) < DAKWERK_M;
      deel.castShadow = schaduw && deel.visible && (!fijn || vliegt) && (!zon || valtInZicht(blok, ik, kant, blik));
      const schuil = deel.visible && verberger.gaatSchuil(deel);
      if (deel.castShadow) laatSchuilgaan(deel, schuil);
      else if (schuil) deel.visible = false;
    });
    return bezig;
  };
}
