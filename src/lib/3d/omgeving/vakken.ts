import * as THREE from 'three';
import { laatLos } from './loslaten';
import { aantalHoeken, hoekVan } from './pand/hoeken';
import { PER_RAND } from './pand/pakIn';
import { maakBlokken } from './zicht/blokken';
import { maakDakraster } from './zicht/dakraster';

/** Zoveel driehoeken zitten er ongeveer in een vak. Minder per vak tekent minder, maar kost meer losse opdrachten. */
const PER_VAK = 1000;
const VAKNAAM = 'vak';

export const isVak = ({ name }: THREE.Object3D) => name === VAKNAAM;

interface Vak {
  materiaal: number;
  /** Alleen los dakwerk, zoals schoorstenen en installaties. */
  fijn: boolean;
  /** Van bovenaf tekenen we een vak met zijn losse dakwerk in één keer: samen één groot vak, met deze naam. */
  groot: string;
  hoeken: number[];
  doos: THREE.Box3;
}

/** Los dakwerk heeft geen echte rand; de bouwer zet er overal dezelfde kleine maat neer. */
const LOS = Math.round(0.02 * PER_RAND);
const isLosDakwerk = (zijden: THREE.BufferAttribute | undefined, hoek: number) =>
  zijden?.getX(hoek) === LOS && zijden.getY(hoek) === LOS;

/** Verdeelt de driehoeken van een tegel over vierkante vakken. Elke driehoek hoort bij precies één vak, met één materiaal. */
export function verdeelInVakken(vorm: THREE.BufferGeometry, perVak = PER_VAK): Vak[] {
  const plek = vorm.getAttribute('position');
  const aantal = aantalHoeken(vorm);
  const zijden = vorm.getAttribute('zijden') as THREE.BufferAttribute | undefined;
  vorm.computeBoundingSphere();
  const { radius: straal, center } = vorm.boundingSphere!;
  const naastElkaar = Math.max(1, Math.round(Math.sqrt(aantal / 3 / perVak)));
  const maat = Math.max(1, (straal * 2) / naastElkaar);
  const [beginX, beginZ] = [center.x - straal, center.z - straal];
  const groepen = vorm.groups.length > 0 ? vorm.groups : [{ start: 0, count: aantal, materialIndex: 0 }];
  const vakken = new Map<string, Vak>();
  const punt = new THREE.Vector3();
  for (const { start, count, materialIndex: materiaal = 0 } of groepen) {
    for (let i = start; i < start + count; i += 3) {
      const eerste = hoekVan(vorm, i);
      const fijn = isLosDakwerk(zijden, eerste);
      const [rij, kolom] = [(plek.getX(eerste) - beginX) / maat, (plek.getZ(eerste) - beginZ) / maat];
      const groot = [materiaal, Math.floor(rij), Math.floor(kolom)].join('/');
      const naam = `${groot}/${fijn}`;
      let vak = vakken.get(naam);
      if (!vak) vakken.set(naam, vak = { materiaal, fijn, groot, hoeken: [], doos: new THREE.Box3() });
      for (let k = 0; k < 3; k++) {
        const hoek = hoekVan(vorm, i + k);
        vak.hoeken.push(hoek);
        vak.doos.expandByPoint(punt.fromBufferAttribute(plek, hoek));
      }
    }
  }
  return [...vakken.values()];
}

type Stuk = Pick<Vak, 'materiaal' | 'doos'> & { begin: number; aantal: number };

/** Het vak leent de gegevens van de tegel, tekent zijn eigen stuk van de rij en heeft een eigen grens, zodat three.js het kan overslaan. */
function maakVak(tegel: THREE.Mesh, rij: THREE.BufferAttribute, { materiaal, doos, begin, aantal }: Stuk): THREE.Mesh {
  const vorm = new THREE.BufferGeometry();
  for (const [naam, waarden] of Object.entries(tegel.geometry.attributes)) vorm.setAttribute(naam, waarden);
  vorm.setIndex(rij).setDrawRange(begin, aantal);
  vorm.boundingBox = doos;
  vorm.boundingSphere = doos.getBoundingSphere(new THREE.Sphere());
  const vak = new THREE.Mesh(vorm, Array.isArray(tegel.material) ? tegel.material[materiaal] : tegel.material);
  vak.name = VAKNAAM;
  vak.matrixAutoUpdate = false;
  vak.castShadow = vak.receiveShadow = true;
  return vak;
}

/** Alle vakken, klein en groot. Ze delen één rij, met de delen van een groot vak achter elkaar; een groot vak kost zo geen geheugen. */
function maakVakken(tegel: THREE.Mesh, vakken: readonly Vak[], aangekleed: boolean): THREE.Mesh[] {
  const groepen = new Map<string, Vak[]>();
  for (const vak of vakken) groepen.set(vak.groot, [...(groepen.get(vak.groot) ?? []), vak]);
  const rij = new THREE.BufferAttribute(new Uint32Array(vakken.reduce((som, { hoeken }) => som + hoeken.length, 0)), 1);
  let plek = 0;
  return [...groepen.values()].flatMap((leden) => {
    const begin = plek;
    const klein = leden.map(({ hoeken, fijn, materiaal, doos }) => {
      rij.array.set(hoeken, plek);
      const vak = maakVak(tegel, rij, { materiaal, doos, begin: plek, aantal: hoeken.length });
      plek += hoeken.length;
      Object.assign(vak.userData, { fijn, inGroot: leden.length > 1 });
      if (aangekleed) vak.userData.blokken = maakBlokken(tegel.geometry.getAttribute('position'), hoeken);
      return vak;
    });
    if (leden.length === 1) return klein;
    const doos = leden.reduce((alles, lid) => alles.union(lid.doos), new THREE.Box3());
    const groot = maakVak(tegel, rij, { materiaal: leden[0]!.materiaal, doos, begin, aantal: plek - begin });
    groot.userData.groot = true;
    groot.visible = false;
    return [...klein, groot];
  });
}

/** De daken waar je niet doorheen kijkt: niet van de hal boven het spoor, want die kan uit staan. */
function dakenVan({ geometry: vorm }: THREE.Mesh) {
  const zijden = vorm.getAttribute('zijden') as THREE.BufferAttribute;
  const gewoon = vorm.groups.find(({ materialIndex }) => materialIndex === 0);
  const tot = vorm.groups.length > 0 ? (gewoon ? gewoon.start + gewoon.count : 0) : Infinity;
  return maakDakraster(vorm, (begin) => begin < tot && !isLosDakwerk(zijden, hoekVan(vorm, begin)));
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
  // Een ruwe tegel ligt nog scheef in wereldmeters; pas als hij is aangekleed weten we wat boven is.
  const aangekleed = tegel.geometry.hasAttribute('zijden');
  tegel.userData.daken = aangekleed ? dakenVan(tegel) : null;
  const vakken = maakVakken(tegel, verdeelInVakken(tegel.geometry, perVak), aangekleed);
  if (vakken.length === 0) return;
  [tegel, ...vakken].forEach(({ geometry }) => laatLos(geometry));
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

/** Verdeelt dingen over vierkante vakken van deze maat. Per vak een eigen tekenopdracht laat weg wat achter je ligt. */
export function perVak<T>(dingen: readonly T[], maat: number, plek: (ding: T) => readonly [x: number, z: number]) {
  const vakken = new Map<string, { midden: [number, number]; leden: T[] }>();
  for (const ding of dingen) {
    const [i, j] = plek(ding).map((waarde) => Math.floor(waarde / maat)) as [number, number];
    const naam = `${i},${j}`;
    let vak = vakken.get(naam);
    if (!vak) vakken.set(naam, vak = { midden: [(i + 0.5) * maat, (j + 0.5) * maat], leden: [] });
    vak.leden.push(ding);
  }
  return [...vakken.values()];
}
