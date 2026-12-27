import * as THREE from 'three';
import { winkelmerk } from '../../merken/winkels';
import type { Stationswinkel } from '../../station/typen';
import type { Hindernis } from '../../wereld/typen';
import { PERRONKIOSK } from '../indeling/perronkiosk';
import { maakPlaatser } from '../plaatsWinkel';
import { bouwKioskhuis, HUISWAND, LUIK } from '../vorm/kiosk/huis';
import { maakGloed } from '../vorm/verf';

/** In zoveel seconden gaat het rolluik open of dicht. */
const LUIK_SEC = 2.5;

/** De drie wanden; de voorkant is de toonbank, of het rolluik als het dicht is. */
function wanden({ plek, breed, diep }: Stationswinkel['pand']): Hindernis[] {
  const [x, z] = [breed / 2 + HUISWAND.dik, -diep - HUISWAND.dik];
  const op = maakPlaatser(plek);
  return ([[-x, -breed / 2, z, 0], [breed / 2, x, z, 0], [-x, x, z, -diep]] as const).map(([x0, x1, z0, z1]) =>
    op.hindernis({ vlak: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], van: 0, tot: HUISWAND.hoog }));
}

/** De buitenkant van alle losstaande kiosken op de perrons, samen in drie tekenopdrachten. Die zie je ook als ze dicht zijn. */
export function maakKioskhuizen(winkels: readonly Stationswinkel[]) {
  const kiosken = winkels.filter(({ soort }) => soort === 'perronkiosk');
  const eerste = kiosken[0];
  if (!eerste) return null;
  const { vast, gloed, luik, vel } = bouwKioskhuis(eerste.naam, winkelmerk(eerste.naam)?.vlak ?? eerste.tint);
  const verf = new THREE.MeshStandardMaterial({ map: vel.kaart, vertexColors: true, roughness: 0.7 });
  const licht = maakGloed(vel.kaart);
  const [huis, naam, luiken] = [[vast, verf], [gloed, licht], [luik, verf]].map(([vorm, stof]) =>
    new THREE.InstancedMesh(vorm as THREE.BufferGeometry, stof as THREE.Material, kiosken.length)) as [Reeks, Reeks, Reeks];
  huis.castShadow = huis.receiveShadow = luiken.receiveShadow = true;
  const stand = new THREE.Matrix4();
  const hier = new THREE.Matrix4();
  const basis = kiosken.map(({ pand: { plek: { x, y, z, hoek }, breed, diep } }) => new THREE.Matrix4()
    .makeRotationY(-hoek).setPosition(x, y, z).scale(new THREE.Vector3(breed / PERRONKIOSK.breed, 1, diep / PERRONKIOSK.diep)));
  const dicht = kiosken.map(() => 1);
  function zetLuik(i: number) {
    // Helemaal open blijft er bovenaan een randje hangen.
    hier.makeTranslation(0, LUIK.y, LUIK.z).scale(new THREE.Vector3(1, Math.max(0.03, dicht[i]!) * LUIK.y, 1));
    luiken.setMatrixAt(i, stand.multiplyMatrices(basis[i]!, hier));
    luiken.instanceMatrix.needsUpdate = true;
    luiken.boundingSphere = null;
  }
  basis.forEach((een, i) => {
    huis.setMatrixAt(i, een);
    naam.setMatrixAt(i, een);
    zetLuik(i);
  });
  return {
    groep: new THREE.Group().add(huis, naam, luiken),
    hindernissen: kiosken.flatMap(({ pand }) => wanden(pand)),
    /** Voor de proef: hoe ver elk rolluik dicht is, van 0 tot 1. */
    dicht: dicht as readonly number[],
    ververs(sec: number, isOpen: (id: string) => boolean) {
      kiosken.forEach(({ id }, i) => {
        const nu = THREE.MathUtils.clamp(dicht[i]! + ((isOpen(id) ? -1 : 1) * sec) / LUIK_SEC, 0, 1);
        if (nu === dicht[i]) return;
        dicht[i] = nu;
        zetLuik(i);
      });
    },
    opruimen() {
      for (const mesh of [huis, naam, luiken]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const deel of [verf, licht, vel.kaart]) deel.dispose();
    },
  };
}

type Reeks = THREE.InstancedMesh;
