import * as THREE from 'three';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import type { Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import type { Hindernis, Plaats } from '@/lib/3d/wereld/typen';
import { maakVolgcamera, type Kijkrichting, type Omgeving } from '@/lib/3d/wereld/volgcamera';
import { BEGIN_M, begrens, zoomMet } from '@/lib/3d/wereld/zoom';

type Hoogtes = [laag: number, hoog: number];
const [MUUR, LUCHT, STRAAT]: [Hoogtes, Hoogtes, Hoogtes] = [[Infinity, Infinity], [-Infinity, Infinity], [0, Infinity]];
const HELLING: [number, number] = [-0.45, 1.3];
/** Zo ver moet je lopen voordat het zonlicht opnieuw wordt gericht. */
const LICHT_M = 6;

/** Camera achter je personage, met alles wat je met kijken en zoomen doet. */
export function maakKijker({ camera, belicht }: Pick<Toneel, 'camera' | 'belicht'>, ruimte: () => Ruimte) {
  camera.fov = 58;
  camera.near = 0.08;
  camera.far = 12_000;
  camera.updateProjectionMatrix();
  const volg = maakVolgcamera(camera);
  const kijk: Kijkrichting = { hoek: 0, helling: 0.16 };
  const licht = new THREE.Vector3(Infinity, 0, 0);
  const straal = new THREE.Raycaster();
  const dicht: Hindernis[] = [];
  let zoom = BEGIN_M;
  let opStraat = true;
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
      kijk.hoek += hoek;
      kijk.helling = begrens(kijk.helling + helling, ...HELLING);
    },
    las: volg.las,
    doorEigenOgen: volg.doorEigenOgen,
    ververs(sec: number, ik: Plaats) {
      opStraat = ik.y > -0.5;
      volg.ververs(sec, ik, zoom, kijk, omgeving);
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
