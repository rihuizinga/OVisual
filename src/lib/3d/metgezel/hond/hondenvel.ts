import * as THREE from 'three';
import { maakHondmateriaal } from './materiaal';
import type { Hondengang } from './hondengang';
import { HONDMAAT, type Hondsoort } from './rassen';
import { vormHond } from './vorm';

const stand = new THREE.Matrix4();
const kleur = new THREE.Color();

/** Waar de lijn aan de halsband zit. */
export function halsband({ x, y, z, hoek, zit, snuffel }: Hondengang, soort: Hondsoort) {
  const { hoog, nek, borst } = HONDMAAT[soort];
  const vooruit = borst * 0.5 + nek * 0.35 * (1 + snuffel * 0.6);
  return { x: x + Math.sin(hoek) * vooruit, y: y + hoog + nek * 0.38 * (1 - snuffel * 2.2) + zit * 0.02, z: z - Math.cos(hoek) * vooruit };
}

/** Alle honden van één soort in één tekenopdracht. */
export function maakHondenvel(soort: Hondsoort, meeste: number, grof = false) {
  const maat = HONDMAAT[soort];
  const vorm = vormHond(maat, grof);
  const rij = (breed: number) =>
    new THREE.InstancedBufferAttribute(new Float32Array(meeste * breed), breed).setUsage(THREE.DynamicDrawUsage);
  const deel = { gang: rij(4), kop: rij(4), vacht: rij(3), buik: rij(3) };
  for (const [naam, waarden] of Object.entries(deel)) vorm.setAttribute(naam, waarden);
  const { vacht, schaduw } = maakHondmateriaal(maat);
  const mesh = new THREE.InstancedMesh(vorm, vacht, meeste);
  mesh.customDepthMaterial = schaduw;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  return {
    mesh,
    begin: () => void (mesh.count = 0),
    voeg(h: Hondengang, tint: number, tijd: number) {
      const i = mesh.count++;
      stand.makeRotationY(-h.hoek).setPosition(h.x, h.y, h.z);
      // De schouders zijn het midden van de vorm; de hond draait om zijn lijf.
      mesh.setMatrixAt(i, stand);
      deel.gang.setXYZW(i, h.fase, h.pas, h.til, h.zit);
      deel.kop.setXYZW(i, h.snuffel, h.kijkt, h.kwispelt, tijd);
      const [boven, onder] = maat.vachten[tint % maat.vachten.length]!;
      kleur.set(boven);
      deel.vacht.setXYZ(i, kleur.r, kleur.g, kleur.b);
      kleur.set(onder);
      deel.buik.setXYZ(i, kleur.r, kleur.g, kleur.b);
    },
    klaar() {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      for (const waarden of Object.values(deel)) waarden.needsUpdate = true;
    },
    opruimen() {
      mesh.dispose();
      for (const ding of [vorm, vacht, schaduw]) ding.dispose();
    },
  };
}

export type Hondenvel = ReturnType<typeof maakHondenvel>;
