import * as THREE from 'three';
import { voltooi, type Werk } from '../../navigatie/werk';
import { maakLichtstand, metBinnenlicht } from '../../station/basis/binnenlicht';
import { voegSamen, type Vorm } from '../../station/basis/vormen';
import type { Stand } from '../../wereld/typen';
import { bouwBinnen } from './binnen';
import { bouwOpbouw } from './kap';
import { bouwLetters, maakLetterstof } from './letters';
import { bouwDeksel, bouwRomp } from './romp';

/** Verder weg zie je niets van de banken. */
const BINNEN_ZICHT_M = 45;

export interface Bootvormen {
  romp: Vorm;
  binnen: Vorm;
  ruiten: Vorm;
  letters: THREE.BufferGeometry;
  deksel: THREE.BufferGeometry;
  lak: THREE.MeshStandardMaterial;
  glas: THREE.MeshStandardMaterial;
  letterstof: THREE.MeshStandardMaterial;
  dekselstof: THREE.Material;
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
  const [letters, letterstof, deksel] = [bouwLetters(), maakLetterstof(), bouwDeksel()];
  const dekselstof = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  return {
    romp, binnen, ruiten, letters, deksel, lak, glas, letterstof, dekselstof,
    opruimen() {
      for (const deel of [romp, binnen, ruiten, letters, deksel, lak, glas, letterstof, dekselstof, letterstof.map]) deel?.dispose();
    },
  };
}

/** Hetzelfde in één keer, voor de proefbank en de tests. */
export const maakBootvormen = (): Bootvormen => voltooi(werkBootvormen());

/**
 * De vloer ligt onder water. Daarom tekenen we de boot en wie erin zit vóór de rest van de wereld, en daarna een onzichtbaar deksel
 * ter hoogte van het water: wat dan nog komt, zoals de gracht, valt daarachter weg.
 */
export const VOLGORDE = { boot: -20, deksel: -19 } as const;

/** Eén boot, met zijn midden op het water. */
export function bouwBoot({ romp, binnen, ruiten, letters, deksel, lak, glas, letterstof, dekselstof }: Bootvormen) {
  const [buiten, interieur, glaswerk, naam] = [
    new THREE.Mesh(romp, lak), new THREE.Mesh(binnen, lak), new THREE.Mesh(ruiten, glas), new THREE.Mesh(letters, letterstof),
  ];
  buiten.castShadow = buiten.receiveShadow = interieur.receiveShadow = true;
  buiten.renderOrder = interieur.renderOrder = VOLGORDE.boot;
  glaswerk.renderOrder = 2;
  const waterdicht = new THREE.Mesh(deksel, dekselstof);
  waterdicht.renderOrder = VOLGORDE.deksel;
  const groep = new THREE.Group().add(buiten, interieur, waterdicht, naam, glaswerk);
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
