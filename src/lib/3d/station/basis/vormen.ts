import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Uiterlijk van een deel. Alles met zo'n verf deelt één materiaal, dus één tekenopdracht. */
export interface Verf {
  kleur: string;
  ruw?: number;
  metaal?: number;
  /** Geeft zelf licht; 1 is een lamp. */
  gloed?: number;
}

export type Vorm = THREE.BufferGeometry;
export type Drie = readonly [number, number, number];

const kleur = new THREE.Color();

/** Legt de verf vast in de hoekpunten. */
export function verf(vorm: Vorm, { kleur: naam, ruw = 0.6, metaal = 0, gloed = 0 }: Verf): Vorm {
  const aantal = vorm.getAttribute('position').count;
  kleur.set(naam);
  const kleuren = new Float32Array(aantal * 3);
  const stof = new Float32Array(aantal * 3);
  for (let i = 0; i < aantal; i++) {
    kleuren.set([kleur.r, kleur.g, kleur.b], i * 3);
    stof.set([ruw, metaal, gloed], i * 3);
  }
  vorm.deleteAttribute('uv');
  vorm.setAttribute('color', new THREE.BufferAttribute(kleuren, 3));
  vorm.setAttribute('stof', new THREE.BufferAttribute(stof, 3));
  if (!vorm.index) vorm.setIndex(Array.from({ length: aantal }, (_, i) => i));
  vorm.clearGroups();
  return vorm;
}

/** Plat vierkantje op een vloer, zoals een streep. */
export function platVlak(hoeken: readonly (readonly [number, number])[], y: number, stijl: Verf): Vorm {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(hoeken.flatMap(([x, z]) => [x, y, z]), 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(hoeken.flatMap(() => [0, 1, 0]), 3));
  vorm.setIndex([0, 1, 2, 0, 2, 3]);
  return verf(vorm, stijl);
}

interface Draai {
  /** Kanteling in graden, in de volgorde om x, om y en om z. */
  draai?: Drie;
}

function zet(vorm: Vorm, [x, y, z]: Drie, { draai }: Draai): Vorm {
  if (draai) {
    const [rx, ry, rz] = draai.map(THREE.MathUtils.degToRad) as [number, number, number];
    vorm.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  }
  return vorm.translate(x, y, z);
}

/** Blok van breed, hoog en diep; de plek is het midden van de onderkant, bij een draai het midden. */
export function doos([b, h, d]: Drie, [x, y, z]: Drie, stijl: Verf, opties: Draai = {}): Vorm {
  const vorm = new THREE.BoxGeometry(b, h, d);
  return verf(zet(vorm, [x, opties.draai ? y : y + h / 2, z], opties), stijl);
}

/** De vlakken van een blok, in de volgorde van three.js; elk vlak zijn twee driehoeken. */
const KANTEN = ['rechts', 'links', 'boven', 'onder', 'voor', 'achter'] as const;

/** Houdt van een blok alleen de kanten over die je ziet; wat in een muur zit hoeft niet getekend. */
export function alleen(blok: Vorm, ...zichtbaar: (typeof KANTEN)[number][]): Vorm {
  const hoeken = [...blok.index!.array];
  return blok.setIndex(zichtbaar.flatMap((kant) => hoeken.slice(KANTEN.indexOf(kant) * 6, (KANTEN.indexOf(kant) + 1) * 6)));
}

/** Blok met zachte randen, voor dichtbij. */
export function zacht([b, h, d]: Drie, [x, y, z]: Drie, stijl: Verf, rond = 0.03, opties: Draai = {}): Vorm {
  const vorm = new RoundedBoxGeometry(b, h, d, 1, Math.min(rond, b / 2.1, h / 2.1, d / 2.1));
  return verf(zet(vorm, [x, opties.draai ? y : y + h / 2, z], opties), stijl);
}

/** Staande buis; de plek is het midden van de onderkant. */
export function buis(straal: number, h: number, [x, y, z]: Drie, stijl: Verf, zijden = 10, boven = straal): Vorm {
  return verf(new THREE.CylinderGeometry(boven, straal, h, zijden).translate(x, y + h / 2, z), stijl);
}

/** Buis tussen twee punten, zoals een leuning. */
export function stang(van: Drie, tot: Drie, straal: number, stijl: Verf, zijden = 6): Vorm {
  const [a, b] = [new THREE.Vector3(...van), new THREE.Vector3(...tot)];
  const lengte = a.distanceTo(b);
  const vorm = new THREE.CylinderGeometry(straal, straal, lengte, zijden);
  const richting = b.clone().sub(a).normalize();
  vorm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), richting));
  a.add(b).multiplyScalar(0.5);
  return verf(vorm.translate(a.x, a.y, a.z), stijl);
}

/** Rond lichaam uit een profiel van straal en hoogte. */
export function draaivorm(profiel: readonly (readonly [number, number])[], [x, y, z]: Drie, stijl: Verf, zijden = 16): Vorm {
  const punten = profiel.map(([r, h]) => new THREE.Vector2(r, h));
  return verf(new THREE.LatheGeometry(punten, zijden).translate(x, y, z), stijl);
}

/** Platte schijf die naar voren (+z) kijkt. */
export function schijf(straal: number, [x, y, z]: Drie, stijl: Verf, zijden = 24): Vorm {
  return verf(new THREE.CircleGeometry(straal, zijden).translate(x, y, z), stijl);
}

/** Zijaanzicht (z, y) dat over de breedte wordt doorgetrokken, zoals een stoelschaal of een trapwang. */
export function profiel(punten: readonly (readonly [number, number])[], breedte: number, [x, y, z]: Drie, stijl: Verf): Vorm {
  const vlak = new THREE.Shape(punten.map(([diep, hoog]) => new THREE.Vector2(-diep, hoog)));
  const vorm = new THREE.ExtrudeGeometry(vlak, { depth: breedte, bevelEnabled: false });
  vorm.rotateY(Math.PI / 2);
  return verf(vorm.translate(x - breedte / 2, y, z), stijl);
}

export function voegSamen(delen: readonly Vorm[]): Vorm {
  const heel = mergeGeometries([...delen], false);
  if (!heel) throw new Error('Vormen passen niet bij elkaar');
  for (const deel of delen) deel.dispose();
  return heel;
}

/** Houdt van een blok alleen de kanten over die je ziet: 0 en 1 zijn opzij, 2 boven, 3 onder, 4 en 5 voor en achter. */
export const kanten = (vorm: Vorm, welke: readonly number[]): Vorm => {
  const index = [...vorm.index!.array];
  return vorm.setIndex(welke.flatMap((kant) => index.slice(kant * 6, kant * 6 + 6)));
};
