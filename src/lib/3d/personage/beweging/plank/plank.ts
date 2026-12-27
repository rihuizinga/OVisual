import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { klem } from '../../../../rekenen/getal';

/** Een halve lengte en een halve breedte van de plank, en de dikte van één deel. Een schatting van een opvouwbare plank. */
export const [HALF_LANG, HALF_BREED, DIK] = [1.15, 0.4, 0.022];
/** Zo steil mag de plank hooguit liggen: een deel van de lengte. */
const STEILST = 1 / 10;

const glad = (t: number) => t * t * (3 - 2 * t);
/** Hoe ver een stuk van een beweging is, van 0 tot 1. */
export const stuk = (t: number, van: number, tot: number) => glad(klem((t - van) / (tot - van), 0, 1));

function blok(maat: readonly [number, number, number], plek: readonly [number, number, number], kleur: string) {
  const vorm = new THREE.BoxGeometry(...maat).translate(...plek);
  const { r, g, b } = new THREE.Color(kleur);
  const kleuren = new Float32Array(vorm.attributes.position!.count * 3);
  for (let i = 0; i < kleuren.length; i += 3) kleuren.set([r, g, b], i);
  return vorm.setAttribute('color', new THREE.BufferAttribute(kleuren, 3));
}

/** Eén van de vier delen: donker, ruw loopvlak in een lichte rand, met geel langs de buitenkant. `x` is de kant waar het deel ligt. */
function deelvorm(kant: 1 | -1) {
  const midden = (kant * HALF_BREED) / 2;
  const [hoog, lang] = [DIK / 2, HALF_LANG / 2];
  return mergeGeometries([
    blok([HALF_BREED - 0.004, DIK, HALF_LANG - 0.006], [midden, hoog, lang], '#aeb4ba'),
    blok([HALF_BREED - 0.07, 0.003, HALF_LANG - 0.05], [midden - kant * 0.012, DIK + 0.001, lang], '#2b2f35'),
    blok([0.03, 0.004, HALF_LANG - 0.02], [kant * (HALF_BREED - 0.018), DIK + 0.0015, lang], '#f2c230'),
  ]);
}

/** Het handvat zit aan de lange kant. */
const handvat = () => mergeGeometries([
  blok([0.025, 0.025, 0.15], [HALF_BREED + 0.045, DIK * 2, HALF_LANG / 2], '#1d1f23'),
  blok([0.05, 0.02, 0.02], [HALF_BREED + 0.02, DIK * 2, HALF_LANG / 2 - 0.07], '#1d1f23'),
  blok([0.05, 0.02, 0.02], [HALF_BREED + 0.02, DIK * 2, HALF_LANG / 2 + 0.07], '#1d1f23'),
]);

const punt = (ouder: THREE.Object3D, x: number, y: number, z: number) => {
  const plek = new THREE.Object3D();
  plek.position.set(x, y, z);
  ouder.add(plek);
  return plek;
};

/**
 * Een loopplank die twee keer dubbelvouwt. De groep staat op de drempel van de trein: z loopt over de plank naar het perron, x is
 * opzij. `vouw` klapt hem open: eerst in de lengte en dan in de breedte.
 */
export function maakPlank() {
  const materiaal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.25 });
  const vormen = [deelvorm(1), deelvorm(-1), handvat()] as const;
  const groep = new THREE.Group();
  const mesh = (vorm: THREE.BufferGeometry) => {
    const deel = new THREE.Mesh(vorm, materiaal);
    deel.castShadow = deel.receiveShadow = true;
    return deel;
  };
  /** Een halve lengte: het vaste deel en de klep die erop ligt. */
  const helft = () => {
    const klep = new THREE.Group().add(mesh(vormen[1]));
    klep.position.y = DIK;
    klep.children[0]!.position.y = -DIK;
    return { groep: new THREE.Group().add(mesh(vormen[0]), klep), klep };
  };
  const [boven, onder] = [helft(), helft()];
  const scharnier = new THREE.Group().add(onder.groep);
  scharnier.position.set(0, 2 * DIK, HALF_LANG);
  onder.groep.position.y = -2 * DIK;
  groep.add(boven.groep, scharnier, mesh(vormen[2]));
  return {
    groep,
    /** Waar een hand hem vastpakt: aan het handvat, aan de helft die openklapt, en aan de klep. */
    grepen: {
      handvat: punt(groep, HALF_BREED + 0.045, DIK * 2, HALF_LANG / 2),
      helft: punt(onder.groep, HALF_BREED, DIK / 2, 0.36),
      klep: punt(boven.klep, -HALF_BREED, -DIK / 2, HALF_LANG - 0.12),
    },
    /** Hoe ver de lengte en de breedte open zijn, allebei van 0 tot 1. */
    vouw(lengte: number, breedte: number) {
      scharnier.rotation.x = -Math.PI * (1 - lengte);
      for (const { klep } of [boven, onder]) klep.rotation.z = -Math.PI * (1 - breedte);
    },
    opruimen() {
      groep.removeFromParent();
      materiaal.dispose();
      for (const vorm of vormen) vorm.dispose();
    },
  };
}
export type Plank = ReturnType<typeof maakPlank>;

/** Hoe schuin de plank ligt als hij van de drempel tot de grond komt, in radialen. */
export const schuinte = (stijging: number, lengte: number) => Math.asin(Math.min(0.9, stijging / (HALF_LANG * (1 + lengte))));
/** Is het hoogteverschil klein genoeg voor deze plank? */
export const plankPast = (stijging: number) => stijging / (2 * HALF_LANG) <= STEILST;
