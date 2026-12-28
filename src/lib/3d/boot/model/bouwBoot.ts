import * as THREE from 'three';
import { voltooi, type Werk } from '../../navigatie/werk';
import { maakLichtstand, metBinnenlicht } from '../../station/basis/binnenlicht';
import { voegSamen, type Vorm } from '../../station/basis/vormen';
import type { Stand } from '../../wereld/typen';
import { bouwBinnen } from './binnen';
import { bouwOpbouw } from './kap';
import { bouwLetters, maakLetterstof } from './letters';
import { bouwRomp } from './romp';

/** Verder weg zie je niets van de banken. */
const BINNEN_ZICHT_M = 45;

export interface Bootvormen {
  romp: Vorm;
  binnen: Vorm;
  ruiten: Vorm;
  letters: THREE.BufferGeometry;
  lak: THREE.MeshStandardMaterial;
  glas: THREE.MeshStandardMaterial;
  letterstof: THREE.MeshStandardMaterial;
  opruimen: () => void;
}

/** Vormen en stoffen die alle rondvaartboten delen, in kleine hapjes, zodat het beeld intussen doorloopt. */
export function* werkBootvormen(): Werk<Bootvormen> {
  const opbouw = bouwOpbouw();
  yield;
  const romp = voegSamen([...bouwRomp(), ...opbouw.delen]);
  yield;
  const ruiten = voegSamen(opbouw.ruiten);
  yield;
  const binnen = voegSamen(bouwBinnen());
  yield;
  // De kap is van glas: binnen schijnt gewoon het daglicht, dus er is geen eigen lamplicht.
  const verf = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const lak = metBinnenlicht(verf, maakLichtstand(), { lak: true });
  const glas = new THREE.MeshStandardMaterial({
    color: '#b9c6c8', roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.2, side: THREE.DoubleSide, forceSinglePass: true,
    depthWrite: false,
  });
  const [letters, letterstof] = [bouwLetters(), maakLetterstof()];
  return {
    romp, binnen, ruiten, letters, lak, glas, letterstof,
    opruimen() {
      for (const deel of [romp, binnen, ruiten, letters, lak, glas, letterstof, letterstof.map]) deel?.dispose();
    },
  };
}

/** Hetzelfde in één keer, voor de proefbank en de tests. */
export const maakBootvormen = (): Bootvormen => voltooi(werkBootvormen());

/** Eén boot, met zijn midden op het water. */
export function bouwBoot({ romp, binnen, ruiten, letters, lak, glas, letterstof }: Bootvormen) {
  const [buiten, interieur, glaswerk, naam] = [
    new THREE.Mesh(romp, lak), new THREE.Mesh(binnen, lak), new THREE.Mesh(ruiten, glas), new THREE.Mesh(letters, letterstof),
  ];
  buiten.castShadow = buiten.receiveShadow = interieur.receiveShadow = true;
  glaswerk.renderOrder = 2;
  const groep = new THREE.Group().add(buiten, interieur, naam, glaswerk);
  return {
    groep,
    /** Hoek 0 vaart naar het noorden, rechtsom. */
    zetOp({ x, y, z, hoek }: Stand) {
      groep.position.set(x, y, z);
      groep.rotation.y = -hoek;
    },
    /** Laat de banken weg als niemand ze kan zien. */
    zetAfstand: (meter: number) => void (interieur.visible = meter < BINNEN_ZICHT_M),
  };
}
export type Boot = ReturnType<typeof bouwBoot>;
