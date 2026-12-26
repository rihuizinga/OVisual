import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PadPlek, Punt } from '../spoor/spoorpad';
import { PERRON_Y } from '../spoor/wereld';

const [HALF, PLAFOND] = [1.36, 2.3];
const RAAM = { onder: 0.82, boven: 1.72 };
/** Een bak van deuren tot deuren, met daarin banken die naar elkaar toe staan. */
const BAK_M = 26;
const BALKON_M = 2.2;
const VAK_M = 1.9;
/** Ruim genoeg voor de afstand die een loper tot de rand houdt; de banken staan ernaast. */
const LOOPSTROOK = 0.86;

export interface Zitplaats {
  x: number;
  z: number;
  hoek: number;
}

type PlekOp = (langs: number) => PadPlek;
type Rand = [opzij: number, hoogte: number];

const stof = (kleur: string, ruw = 0.8) =>
  new THREE.MeshStandardMaterial({ color: kleur, roughness: ruw, emissive: kleur, emissiveIntensity: 0.1, side: THREE.DoubleSide });

/** Lange strook van `van` naar `tot`, meebuigend met het spoor. */
function strook(plekOp: PlekOp, begin: number, lengte: number, [van, tot]: [Rand, Rand], materiaal: THREE.Material): THREE.Mesh {
  const [plekken, index]: [number[], number[]] = [[], []];
  const stappen = Math.ceil(lengte / 2);
  for (let i = 0; i <= stappen; i++) {
    const { x, z, dx, dz } = plekOp(begin + (i / stappen) * lengte);
    for (const [opzij, hoogte] of [van, tot]) plekken.push(x - dz * opzij, PERRON_Y + hoogte, z + dx * opzij);
    if (i < stappen) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return new THREE.Mesh(vorm, materiaal);
}

function bank() {
  const blok = (b: number, h: number, d: number, y: number, z: number) => new THREE.BoxGeometry(b, h, d).translate(0, y, z);
  return {
    kussen: mergeGeometries([blok(0.46, 0.14, 0.46, 0.4, -0.02), blok(0.46, 0.72, 0.1, 0.8, 0.24)]),
    hoofdsteun: blok(0.34, 0.16, 0.12, 1.2, 0.23),
    voet: blok(0.4, 0.32, 0.3, 0.17, 0.05),
  };
}

/** Plaatst dezelfde vorm op veel plekken met één tekenopdracht. */
function reeks(vorm: THREE.BufferGeometry, materiaal: THREE.Material, plekken: readonly Zitplaats[]): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(vorm, materiaal, plekken.length);
  const matrix = new THREE.Matrix4();
  plekken.forEach(({ x, z, hoek }, i) => mesh.setMatrixAt(i, matrix.makeRotationY(-hoek).setPosition(x, PERRON_Y, z)));
  return mesh;
}

/** Verdeelt de trein in banken, stijlen naast de ramen en palen bij de deuren. */
function deelIn(plekOp: PlekOp, begin: number, lengte: number) {
  const [stoelen, stijlen, palen, schotten]: Zitplaats[][] = [[], [], [], []];
  const zet = (lijst: Zitplaats[], langs: number, opzij: number, achteruit = false) => {
    const { x, z, dx, dz } = plekOp(begin + langs);
    lijst.push({ x: x - dz * opzij, z: z + dx * opzij, hoek: Math.atan2(dx, -dz) + (achteruit ? Math.PI : 0) });
  };
  for (let bak = 2; bak < lengte - 6; bak += BAK_M) {
    const eind = Math.min(bak + BAK_M, lengte - 2);
    for (const kant of [-1, 1]) {
      for (const langs of [bak, bak + BALKON_M - 0.1]) zet(schotten!, langs, kant * (0.5 + (HALF - 0.5) / 2));
      zet(palen!, bak + 0.3, kant * 0.72);
      zet(palen!, bak + BALKON_M - 0.3, kant * 0.72);
      for (let vak = bak + BALKON_M; vak + VAK_M < eind; vak += VAK_M) {
        zet(stijlen!, vak, kant * HALF);
        for (const opzij of [0.64, 1.11]) {
          zet(stoelen!, vak + 0.34, kant * opzij);
          zet(stoelen!, vak + VAK_M - 0.34, kant * opzij, true);
        }
      }
    }
  }
  return { stoelen: stoelen!, stijlen: stijlen!, palen: palen!, schotten: schotten! };
}

/** Binnenkant van een trein, nagemaakt: ramen, banken en verlichting. De plek en de lengte zijn echt. */
export function bouwInterieur(plekOp: PlekOp, begin: number, lengte: number) {
  const groep = new THREE.Group();
  const [wand, blauw] = [stof('#e9e6dc'), stof('#4b6190', 0.95)];
  const lamp = new THREE.MeshBasicMaterial({ color: '#fff4de', side: THREE.DoubleSide });
  const glas = new THREE.MeshStandardMaterial({
    color: '#a9c4d6', transparent: true, opacity: 0.14, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false,
  });
  const leg = (van: Rand, tot: Rand, materiaal: THREE.Material) => groep.add(strook(plekOp, begin, lengte, [van, tot], materiaal));
  leg([-HALF, 0.01], [HALF, 0.01], stof('#4a5160'));
  leg([-LOOPSTROOK / 2, 0.02], [LOOPSTROOK / 2, 0.02], stof('#6b7485'));
  leg([-HALF + 0.3, PLAFOND], [HALF - 0.3, PLAFOND], wand);
  for (const kant of [-1, 1]) {
    const buiten = kant * HALF;
    leg([buiten, 0], [buiten, RAAM.onder], wand);
    leg([buiten, RAAM.onder], [buiten, RAAM.boven], glas);
    leg([buiten, RAAM.boven], [kant * (HALF - 0.3), PLAFOND], wand);
    leg([kant * 0.3, PLAFOND - 0.02], [kant * 0.42, PLAFOND - 0.02], lamp);
    leg([kant * 0.78, 1.86], [buiten, 1.86], stof('#b9c0c9', 0.4));
  }
  const { stoelen, stijlen, palen, schotten } = deelIn(plekOp, begin, lengte);
  const { kussen, hoofdsteun, voet } = bank();
  const hoog = RAAM.boven - RAAM.onder + 0.06;
  groep.add(
    reeks(new THREE.BoxGeometry(HALF - 0.5, PLAFOND, 0.06).translate(0, PLAFOND / 2, 0), wand, schotten),
    reeks(kussen, blauw, stoelen),
    reeks(hoofdsteun, stof('#d9b765', 0.95), stoelen),
    reeks(voet, stof('#3a3f4a'), stoelen),
    reeks(new THREE.BoxGeometry(0.07, hoog, 0.26).translate(0, RAAM.onder + hoog / 2 - 0.03, 0), wand, stijlen),
    reeks(new THREE.CylinderGeometry(0.02, 0.02, PLAFOND, 8).translate(0, PLAFOND / 2, 0), stof('#ffcc33', 0.4), palen),
  );
  for (const langs of [0.6, lengte - 0.6]) {
    const { x, z, dx, dz } = plekOp(begin + langs);
    const kopwand = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, PLAFOND), wand);
    kopwand.position.set(x, PERRON_Y + PLAFOND / 2, z);
    kopwand.rotation.y = Math.atan2(dx, dz);
    groep.add(kopwand);
  }
  return { groep, stoelen };
}

/** Het gangpad als vlak waarop je kunt lopen. */
export function gangpad(plekOp: PlekOp, begin: number, lengte: number): Punt[] {
  const stappen = Math.ceil(lengte / 4);
  const kant = (opzij: number) =>
    Array.from({ length: stappen + 1 }, (_, i): Punt => {
      const { x, z, dx, dz } = plekOp(begin + 1 + (i / stappen) * (lengte - 2));
      return [x - dz * opzij, z + dx * opzij];
    });
  return [...kant(LOOPSTROOK), ...kant(-LOOPSTROOK).reverse()];
}
