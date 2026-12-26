import * as THREE from 'three';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import { LIFT_FOV, maakLiftcamera } from '@/lib/3d/wereld/liftcamera';
import type { Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import type { Hindernis, Plaats } from '@/lib/3d/wereld/typen';
import { draaiNaar } from '@/lib/3d/wereld/vlieg';
import { maakVolgcamera, type Kijkrichting, type Omgeving } from '@/lib/3d/wereld/volgcamera';
import { BEGIN_M, begrens, EIGEN_OGEN_M, zoomMet } from '@/lib/3d/wereld/zoom';

type Hoogtes = [laag: number, hoog: number];
const [MUUR, LUCHT, STRAAT]: [Hoogtes, Hoogtes, Hoogtes] = [[Infinity, Infinity], [-Infinity, Infinity], [0, Infinity]];
const HELLING: [number, number] = [-0.45, 1.3];
/** Zo ver moet je lopen voordat het zonlicht opnieuw wordt gericht. */
const LICHT_M = 6;
/** Heb je zelf rondgekeken, dan blijft de camera zo lang staan voordat hij weer achter je komt. */
const EIGEN_BLIK_S = 3;
/** Rustig meedraaien. */
const MEEDRAAI = 0.18;
const FOV = 58;
const WISSEL_S = 0.6;

/** Schuift het beeld in een halve seconde van achter je naar een hoek van de lift, en terug. */
function maakLiftbeeld(camera: THREE.PerspectiveCamera) {
  const lift = maakLiftcamera();
  let deel = 0;
  return {
    binnen: () => deel > 0.5,
    ververs(sec: number, ik: Plaats, kijkhoek: number, vlak: readonly Punt[] | null) {
      deel = begrens(deel + (vlak ? sec : -sec) / WISSEL_S, 0, 1);
      if (vlak) lift.ververs(sec, ik, kijkhoek, vlak);
      if (deel === 0) lift.vergeet();
      const zacht = deel * deel * (3 - 2 * deel);
      if (zacht > 0) {
        camera.position.lerp(lift.plek, zacht);
        camera.quaternion.slerp(lift.draai, zacht);
      }
      const fov = FOV + (LIFT_FOV - FOV) * zacht;
      if (camera.fov === fov) return;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
  };
}

/** Camera achter je personage, met alles wat je met kijken en zoomen doet. */
export function maakKijker(
  { camera, belicht }: Pick<Toneel, 'camera' | 'belicht'>, ruimte: () => Ruimte, inLift: (ik: Plaats) => readonly Punt[] | null,
) {
  camera.fov = FOV;
  camera.near = 0.08;
  camera.far = 12_000;
  camera.updateProjectionMatrix();
  const volg = maakVolgcamera(camera);
  const liftbeeld = maakLiftbeeld(camera);
  const kijk: Kijkrichting = { hoek: 0, helling: 0.16 };
  const licht = new THREE.Vector3(Infinity, 0, 0);
  const straal = new THREE.Raycaster();
  const dicht: Hindernis[] = [];
  let zoom = BEGIN_M;
  let opStraat = true;
  let sindsBlik = EIGEN_BLIK_S;
  /** Hier draait de blik rustig heen, tot je zelf rondkijkt. */
  let blik: number | null = null;
  const omgeving: Omgeving = {
    dicht,
    hoogtes: ({ x, y, z }) => (ruimte().dicht(x, y, z) ? MUUR : opStraat ? STRAAT : LUCHT),
  };
  return {
    kijk,
    dicht,
    zoom: () => zoom,
    zetZoom: (nieuw: number) => void (zoom = nieuw),
    zoomMet: (factor: number) => (zoom = zoomMet(zoom, factor)),
    draai(hoek: number, helling: number) {
      [sindsBlik, blik] = [0, null];
      kijk.hoek += hoek;
      kijk.helling = begrens(kijk.helling + helling, ...HELLING);
    },
    /** Loop je vanzelf ergens heen, dan komt de camera achter je. */
    kijkMee(sec: number, hoek: number) {
      sindsBlik += sec;
      blik = null;
      if (sindsBlik > EIGEN_BLIK_S) kijk.hoek = draaiNaar(kijk.hoek, hoek, sec * MEEDRAAI);
    },
    kijkNaar: (hoek: number) => void (blik = hoek),
    /** Het licht richt zich opnieuw, bijvoorbeeld omdat de wereld is verschoven. */
    richtLicht: () => void licht.setX(Infinity),
    las: volg.las,
    doorEigenOgen: () => volg.doorEigenOgen() && !liftbeeld.binnen(),
    ververs(sec: number, ik: Plaats) {
      opStraat = ik.y > -0.5;
      if (blik !== null) kijk.hoek = draaiNaar(kijk.hoek, blik, sec * MEEDRAAI);
      volg.ververs(sec, ik, zoom, kijk, omgeving);
      // Wie zelf door zijn eigen ogen wil kijken, mag dat ook in de lift.
      liftbeeld.ververs(sec, ik, kijk.hoek, zoom < EIGEN_OGEN_M ? null : inLift(ik));
      if (Math.hypot(licht.x - ik.x, licht.z - ik.z) > LICHT_M + Math.max(0, ik.y)) belicht(licht.set(ik.x, 0, ik.z));
    },
    /** De richting waarin je tikte, vanaf de camera. */
    richting(x: number, y: number): Plaats {
      camera.updateMatrixWorld();
      straal.setFromCamera(new THREE.Vector2(x, y), camera);
      return straal.ray.direction;
    },
  };
}
