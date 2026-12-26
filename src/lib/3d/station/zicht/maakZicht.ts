import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';
import type { Beweger } from '../basis/bouwplaats';
import type { Beeld, Gelaagd } from './gelaagd';

/** Hoger dan dit onder de straat zie je alleen de hal, lager alleen de perrons, tenzij je bij de vide staat. */
const DIEP_Y = -6;

export interface Zicht {
  /** Midden van het station, en hoe ver daarvandaan je de verdieping onder de straat nog kunt zien. */
  v: number;
  u: number;
  straal: number;
  /** Wat hier helemaal onder ligt, zie je alleen als je beneden bent of dicht bij een opening in de vloer staat. */
  diep?: { grens: number; bijOpening: (v: number, u: number) => boolean };
}

export interface Lagen {
  boven: THREE.Group;
  onder: THREE.Group;
  /** Vormen met alle verdiepingen in één; ze hangen los van de twee groepen. */
  gelaagd: readonly Gelaagd[];
}

/** Vaste losse delen die helemaal onder de grens liggen, zoals het spoor. */
const zoekDiep = (onder: THREE.Group, grens: number) => onder.children
  .filter((deel) => deel.userData.vast && new THREE.Box3().setFromObject(deel).max.y < grens);

/** Toont alleen de verdieping die je kunt zien; bij de vide zijn dat ze allebei. Zegt terug wat er in beeld is. */
export function maakZicht(
  { boven, onder, gelaagd }: Lagen,
  { v, u, straal, diep }: Zicht,
  bewegers: readonly Beweger[] = [],
): (ik: Plaats) => Beeld {
  const kiesKlein = maakKleinZicht(bewegers);
  const werpers: THREE.Object3D[] = [];
  for (const deel of [boven, ...gelaagd.map(({ mesh }) => mesh)]) deel.traverse((lid) => lid.castShadow && werpers.push(lid));
  const diepe = diep ? zoekDiep(onder, diep.grens) : [];
  let beeld: Beeld = { boven: true, onder: true, diep: true };
  return (ik) => {
    const bijVide = Math.hypot(ik.x - v, ik.z - u) < straal;
    const nu: Beeld = {
      boven: ik.y > DIEP_Y || bijVide,
      onder: ik.y < -1 || bijVide,
      diep: ik.y < -1 || !diep || diep.bijOpening(ik.x, ik.z),
    };
    kiesKlein(ik, nu.diep);
    // Op het perron komt geen zon: dan hoeft het gebouw boven je ook geen schaduw te maken.
    for (const deel of werpers) deel.castShadow = ik.y > DIEP_Y;
    if (nu.boven === beeld.boven && nu.onder === beeld.onder && nu.diep === beeld.diep) return beeld;
    [boven.visible, onder.visible] = [nu.boven, nu.onder];
    for (const deel of diepe) deel.visible = nu.diep;
    for (const { toon } of gelaagd) toon(nu);
    return (beeld = nu);
  };
}

/** Wijzers, schermen en liftcabines binnen: van buiten zie je die niet meer als je een eind weg bent. */
function maakKleinZicht(bewegers: readonly Beweger[]): (ik: Plaats, isDichtbij: boolean) => void {
  const klein = bewegers.flatMap(({ groep, vanBuiten }) => (groep && vanBuiten
    ? [{ groep, vanBuiten, vak: new THREE.Box3().setFromObject(groep) }] : []));
  const hier = new THREE.Vector3();
  return (ik, isDichtbij) => {
    hier.set(ik.x, ik.y, ik.z);
    for (const { groep, vak, vanBuiten } of klein) groep.visible = isDichtbij || vak.distanceToPoint(hier) < vanBuiten;
  };
}
