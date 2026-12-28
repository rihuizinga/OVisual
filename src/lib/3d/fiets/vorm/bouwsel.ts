import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Punt op een fiets: naar rechts, omhoog en vooruit, in meters vanaf de grond midden tussen de wielen. */
export type Fietspunt = readonly [rechts: number, hoog: number, vooruit: number];

export type Stof =
  | 'lak' | 'rubber' | 'chroom' | 'zwart' | 'leer' | 'wit' | 'rood' | 'kunststof' | 'hout' | 'licht' | 'achterlicht'
  | 'huid' | 'jas' | 'broek' | 'helm' | 'karton' | 'papier' | 'brood' | 'groen'
  | 'vloer' | 'wand' | 'plafond' | 'staal' | 'lamp' | 'streep' | 'accent' | 'schaduw'
  | 'oranje' | 'creme' | 'led' | 'gietvloer' | 'ruwbeton' | 'blauw' | 'glasgroen' | 'melkglas' | 'steenbeton'
  | 'gaas' | 'grijsvloer' | 'diepblauw' | 'verzinkt' | 'baksteen' | 'betonplaat' | 'houtwol' | 'noodgroen';

interface Stofwaarde {
  kleur: string;
  ruw: number;
  metaal: number;
  /** Straalt zelf als het donker is. */
  gloed?: number;
  /** 1 krijgt de kleur van de fiets, 2 is een tegelvloer en 3 een wand van panelen. */
  patroon?: 1 | 2 | 3;
}

export const STOFFEN: Record<Stof, Stofwaarde> = {
  lak: { kleur: '#ffffff', ruw: 0.32, metaal: 0.15, patroon: 1 },
  rubber: { kleur: '#1c1c1d', ruw: 0.92, metaal: 0 },
  chroom: { kleur: '#8f9398', ruw: 0.36, metaal: 0.7 },
  zwart: { kleur: '#1d1e20', ruw: 0.45, metaal: 0.2 },
  leer: { kleur: '#3b2a20', ruw: 0.7, metaal: 0 },
  wit: { kleur: '#eceae2', ruw: 0.5, metaal: 0 },
  rood: { kleur: '#b3201c', ruw: 0.3, metaal: 0 },
  kunststof: { kleur: '#4a4d52', ruw: 0.75, metaal: 0 },
  hout: { kleur: '#94765a', ruw: 0.8, metaal: 0 },
  licht: { kleur: '#fff3d6', ruw: 0.2, metaal: 0, gloed: 1 },
  achterlicht: { kleur: '#c4120e', ruw: 0.25, metaal: 0, gloed: 0.55 },
  huid: { kleur: '#c98f6d', ruw: 0.7, metaal: 0 },
  jas: { kleur: '#d9912b', ruw: 0.8, metaal: 0 },
  broek: { kleur: '#34506e', ruw: 0.9, metaal: 0 },
  helm: { kleur: '#3f9aa8', ruw: 0.4, metaal: 0 },
  karton: { kleur: '#b58d5c', ruw: 0.9, metaal: 0 },
  papier: { kleur: '#d8c7a4', ruw: 0.9, metaal: 0 },
  brood: { kleur: '#b9783a', ruw: 0.85, metaal: 0 },
  groen: { kleur: '#4f7d3a', ruw: 0.8, metaal: 0 },
  vloer: { kleur: '#a5a29b', ruw: 0.7, metaal: 0, patroon: 2 },
  wand: { kleur: '#dcdad3', ruw: 0.8, metaal: 0, patroon: 3 },
  plafond: { kleur: '#b9bab8', ruw: 0.9, metaal: 0 },
  staal: { kleur: '#8b9196', ruw: 0.45, metaal: 0.55 },
  lamp: { kleur: '#fff6e4', ruw: 0.5, metaal: 0, gloed: 0.2 },
  streep: { kleur: '#e6e3da', ruw: 0.6, metaal: 0 },
  accent: { kleur: '#1f6f8b', ruw: 0.5, metaal: 0.1 },
  schaduw: { kleur: '#6f6d68', ruw: 0.75, metaal: 0, patroon: 2 },
  oranje: { kleur: '#a04e24', ruw: 0.6, metaal: 0 },
  creme: { kleur: '#d9c39c', ruw: 0.9, metaal: 0, gloed: 0.012 },
  led: { kleur: '#fff0d2', ruw: 0.5, metaal: 0, gloed: 0.11 },
  gietvloer: { kleur: '#a9a79f', ruw: 0.65, metaal: 0 },
  blauw: { kleur: '#2467ad', ruw: 0.6, metaal: 0 },
  glasgroen: { kleur: '#7fa9a4', ruw: 0.25, metaal: 0.1, gloed: 0.06 },
  melkglas: { kleur: '#a9bfb4', ruw: 0.18, metaal: 0.05, gloed: 0.02 },
  baksteen: { kleur: '#6a3f36', ruw: 0.9, metaal: 0 },
  betonplaat: { kleur: '#8c887e', ruw: 0.75, metaal: 0 },
  noodgroen: { kleur: '#1f9d63', ruw: 0.5, metaal: 0, gloed: 0.25 },
  houtwol: { kleur: '#d2d0c8', ruw: 0.95, metaal: 0, gloed: 0.01 },
  verzinkt: { kleur: '#737a7e', ruw: 0.5, metaal: 0.35 },
  diepblauw: { kleur: '#06419e', ruw: 0.4, metaal: 0.05 },
  grijsvloer: { kleur: '#6e6d68', ruw: 0.7, metaal: 0 },
  gaas: { kleur: '#8b877d', ruw: 0.7, metaal: 0.1, gloed: 0.004 },
  steenbeton: { kleur: '#8f887b', ruw: 0.85, metaal: 0 },
  ruwbeton: { kleur: '#837f78', ruw: 0.95, metaal: 0 },
};

const naar3d = ([rechts, hoog, vooruit]: Fietspunt) => new THREE.Vector3(rechts, hoog, -vooruit);

function kleur(vorm: THREE.BufferGeometry, stof: Stof, lak: THREE.Color): THREE.BufferGeometry {
  const { kleur: naam, ruw, metaal, gloed = 0, patroon = 0 } = STOFFEN[stof];
  const tint = stof === 'lak' ? lak : new THREE.Color(naam);
  const aantal = vorm.getAttribute('position').count;
  const [kleuren, stoffen] = [new Float32Array(aantal * 3), new Float32Array(aantal * 4)];
  for (let i = 0; i < aantal; i++) {
    kleuren.set([tint.r, tint.g, tint.b], i * 3);
    stoffen.set([ruw, metaal, gloed, patroon], i * 4);
  }
  vorm.setAttribute('color', new THREE.BufferAttribute(kleuren, 3));
  vorm.setAttribute('stof', new THREE.BufferAttribute(stoffen, 4));
  vorm.deleteAttribute('uv');
  return vorm;
}

/** Verzamelt buizen, ringen en blokken tot één vorm, zodat een hele fiets één tekenopdracht kan zijn. */
export function maakBouwsel(lak: THREE.ColorRepresentation = '#ffffff') {
  const delen: THREE.BufferGeometry[] = [];
  const lakkleur = new THREE.Color(lak);
  const voegToe = (vorm: THREE.BufferGeometry, stof: Stof) => {
    delen.push(kleur(vorm.index ? vorm.toNonIndexed() : vorm, stof, lakkleur));
  };
  return {
    /** Rechte buis; geef twee dikten voor een taps toelopende. */
    buis(van: Fietspunt, naar: Fietspunt, dik: number, stof: Stof, zijden = 8, dikEind = dik) {
      const [a, b] = [naar3d(van), naar3d(naar)];
      const as = b.clone().sub(a);
      const vorm = new THREE.CylinderGeometry(dikEind, dik, as.length(), zijden, 1, zijden < 4);
      vorm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), as.normalize()));
      vorm.translate(...a.add(b).multiplyScalar(0.5).toArray());
      voegToe(vorm, stof);
    },
    /** Gebogen buis door een rij punten. */
    bocht(punten: readonly Fietspunt[], dik: number, stof: Stof, stukken = 16, zijden = 8) {
      const lijn = new THREE.CatmullRomCurve3(punten.map(naar3d), false, 'centripetal');
      voegToe(new THREE.TubeGeometry(lijn, stukken, dik, zijden), stof);
    },
    /** Staande ring rond een as, zoals een band of velg. */
    ring([rechts, hoog, vooruit]: Fietspunt, straal: number, dik: number, stof: Stof, rond = 36, zijden = 8) {
      voegToe(new THREE.TorusGeometry(straal, dik, zijden, rond).rotateY(Math.PI / 2).translate(rechts, hoog, -vooruit), stof);
    },
    /** Rond schijfje of naaf dwars op de rijrichting. */
    schijf([rechts, hoog, vooruit]: Fietspunt, straal: number, breed: number, stof: Stof, zijden = 16) {
      voegToe(new THREE.CylinderGeometry(straal, straal, breed, zijden).rotateZ(Math.PI / 2).translate(rechts, hoog, -vooruit), stof);
    },
    doos([rechts, hoog, vooruit]: Fietspunt, [breed, hoogte, lang]: Fietspunt, stof: Stof, kantel = 0) {
      voegToe(new THREE.BoxGeometry(breed, hoogte, lang).rotateX(kantel).translate(rechts, hoog, -vooruit), stof);
    },
    bol([rechts, hoog, vooruit]: Fietspunt, [breed, hoogte, lang]: Fietspunt, stof: Stof, fijn = 12) {
      voegToe(new THREE.SphereGeometry(1, fijn, Math.ceil(fijn * 0.7)).scale(breed, hoogte, lang).translate(rechts, hoog, -vooruit), stof);
    },
    vorm: voegToe,
    /** Een vorm die al uit een ander bouwsel komt. */
    gekleurd: (vorm: THREE.BufferGeometry) => void delen.push(vorm),
    klaar: (): THREE.BufferGeometry => mergeGeometries(delen),
  };
}

export type Bouwsel = ReturnType<typeof maakBouwsel>;

