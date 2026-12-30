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
  /** Een verdiept pad in de buitenlucht: daar zie je de perrons niet, en de laag erboven alleen bij de zaal. */
  laagte?: { op: (v: number, u: number) => boolean; zaal: (v: number, u: number) => boolean };
  /** Omtrek van de hal, en waarvandaan je er met geen mogelijkheid in kijkt. */
  hal?: { vak: readonly [v0: number, u0: number, v1: number, u1: number]; blind: (v: number, u: number) => boolean };
}

/** Zo ver van de hal zie je geen klein werk meer, en zo ver alleen nog de grote vlakken. */
const [MIDDEL_M, VER_M] = [18, 48];
/** Verder van de hal kijk je niet meer door de vide naar beneden. */
const VIDE_M = 8;

/** Verder komt ook bij een lage zon de schaduw van het gebouw niet. */
const SCHADUW_M = 300;

/** Hoe ver je buiten staat: 0 is binnen of vlakbij. */
function maakGrof(hal: Zicht['hal']): (ik: Plaats) => { grof: 0 | 1 | 2; bijHal: boolean; inSchaduw: boolean } {
  if (!hal) return () => ({ grof: 0, bijHal: true, inSchaduw: true });
  const { vak: [v0, u0, v1, u1], blind } = hal;
  return ({ x, z }) => {
    const ver = Math.hypot(Math.max(v0 - x, 0, x - v1), Math.max(u0 - z, 0, z - u1));
    return { grof: ver > VER_M || blind(x, z) ? 2 : ver > MIDDEL_M ? 1 : 0, bijHal: ver < VIDE_M, inSchaduw: ver < SCHADUW_M };
  };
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
  { v, u, straal, diep, laagte, hal }: Zicht,
  bewegers: readonly Beweger[] = [],
): (ik: Plaats) => Beeld {
  const [kiesKlein, meetGrof] = [maakKleinZicht(bewegers), maakGrof(hal)];
  const werpers: { deel: THREE.Object3D; totGrof: number }[] = [];
  // Meubels geven alleen schaduw als je binnen bent, de rest van het gebouw tot je ver weg staat; gevels en dak zover hun schaduw reikt.
  const meld = (groep: THREE.Object3D, totGrof?: number) => groep.traverse((deel) => {
    if (deel.castShadow) werpers.push({ deel, totGrof: totGrof ?? (deel instanceof THREE.BatchedMesh ? 0 : 2) });
  });
  meld(boven);
  for (const { mesh } of gelaagd) meld(mesh, 1);
  const diepe = diep ? zoekDiep(onder, diep.grens) : [];
  let beeld: Beeld = { boven: true, onder: true, diep: true, grof: 0 };
  return (ik) => {
    const bijVide = Math.hypot(ik.x - v, ik.z - u) < straal;
    const { grof, bijHal, inSchaduw } = meetGrof(ik);
    const [onderin, buiten] = [ik.y < -1, ik.y > DIEP_Y && ik.y < -0.3 && (laagte?.op(ik.x, ik.z) ?? false)];
    const nu: Beeld = {
      boven: ik.y > DIEP_Y || bijVide,
      onder: buiten ? laagte!.zaal(ik.x, ik.z) : onderin || (bijVide && bijHal) || (diep?.bijOpening(ik.x, ik.z) ?? false),
      diep: !buiten && (onderin || !diep || diep.bijOpening(ik.x, ik.z)),
      grof: onderin && !buiten ? 0 : grof,
    };
    kiesKlein(ik, nu);
    // Op het perron komt geen zon: dan hoeft het gebouw boven je ook geen schaduw te maken.
    for (const { deel, totGrof } of werpers) deel.castShadow = ik.y > DIEP_Y && inSchaduw && grof <= totGrof;
    if (nu.boven === beeld.boven && nu.onder === beeld.onder && nu.diep === beeld.diep && nu.grof === beeld.grof) return beeld;
    [boven.visible, onder.visible] = [nu.boven, nu.onder];
    for (const deel of diepe) deel.visible = nu.diep;
    for (const { toon } of gelaagd) toon(nu);
    return (beeld = nu);
  };
}

/** Wijzers, schermen en liftcabines binnen: van buiten zie je die niet meer als je een eind weg bent. */
function maakKleinZicht(bewegers: readonly Beweger[]): (ik: Plaats, beeld: Beeld) => void {
  const klein = bewegers.flatMap(({ groep, vanBuiten, ver }) => (groep && vanBuiten
    ? [{ groep, vanBuiten, ver, vak: new THREE.Box3().setFromObject(groep) }] : []));
  const hier = new THREE.Vector3();
  return (ik, { diep, grof = 0 }) => {
    hier.set(ik.x, ik.y, ik.z);
    for (const { groep, vak, vanBuiten, ver } of klein) {
      const afstand = vak.distanceToPoint(hier);
      groep.visible = diep || (grof < 2 && afstand < vanBuiten);
      if (ver) ver.groep.visible = !groep.visible && grof < 2 && afstand < ver.tot;
    }
  };
}
