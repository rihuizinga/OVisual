import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Punt op een fiets: naar rechts, omhoog en vooruit, in meters vanaf de grond midden tussen de wielen. */
export type Fietspunt = readonly [rechts: number, hoog: number, vooruit: number];

export type Stof = 'lak' | 'rubber' | 'chroom' | 'zwart' | 'leer' | 'wit' | 'rood' | 'kunststof' | 'hout' | 'licht' | 'achterlicht';

interface Stofwaarde {
  kleur: string;
  ruw: number;
  metaal: number;
  /** Straalt zelf als het donker is. */
  gloed?: number;
}

export const STOFFEN: Record<Stof, Stofwaarde> = {
  lak: { kleur: '#ffffff', ruw: 0.32, metaal: 0.15 },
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
};

const naar3d = ([rechts, hoog, vooruit]: Fietspunt) => new THREE.Vector3(rechts, hoog, -vooruit);

function kleur(vorm: THREE.BufferGeometry, stof: Stof, lak: THREE.Color): THREE.BufferGeometry {
  const { kleur: naam, ruw, metaal, gloed = 0 } = STOFFEN[stof];
  const tint = stof === 'lak' ? lak : new THREE.Color(naam);
  const aantal = vorm.getAttribute('position').count;
  const [kleuren, stoffen] = [new Float32Array(aantal * 3), new Float32Array(aantal * 3)];
  for (let i = 0; i < aantal; i++) {
    kleuren.set([tint.r, tint.g, tint.b], i * 3);
    stoffen.set([ruw, metaal, gloed], i * 3);
  }
  vorm.setAttribute('color', new THREE.BufferAttribute(kleuren, 3));
  vorm.setAttribute('stof', new THREE.BufferAttribute(stoffen, 3));
  vorm.deleteAttribute('uv');
  return vorm;
}

/** Verzamelt buizen, ringen en blokken tot één vorm, zodat een hele fiets één tekenopdracht kan zijn. */
export function maakBouwsel(lak: THREE.ColorRepresentation = '#ffffff') {
  const delen: { vorm: THREE.BufferGeometry; lak: boolean }[] = [];
  const lakkleur = new THREE.Color(lak);
  const voegToe = (vorm: THREE.BufferGeometry, stof: Stof) => {
    delen.push({ vorm: kleur(vorm.index ? vorm.toNonIndexed() : vorm, stof, lakkleur), lak: stof === 'lak' });
  };
  return {
    /** Rechte buis; geef twee dikten voor een taps toelopende. */
    buis(van: Fietspunt, naar: Fietspunt, dik: number, stof: Stof, zijden = 8, dikEind = dik) {
      const [a, b] = [naar3d(van), naar3d(naar)];
      const as = b.clone().sub(a);
      const vorm = new THREE.CylinderGeometry(dikEind, dik, as.length(), zijden, 1);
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
    /** Alles bij elkaar; `alleen` splitst lak en de rest, zodat geparkeerde fietsen elk een eigen kleur krijgen. */
    klaar(alleen?: 'lak' | 'rest'): THREE.BufferGeometry | null {
      const gekozen = delen.filter((deel) => !alleen || deel.lak === (alleen === 'lak')).map(({ vorm }) => vorm);
      return gekozen.length ? mergeGeometries(gekozen) : null;
    },
  };
}

export type Bouwsel = ReturnType<typeof maakBouwsel>;

/** Eén materiaal voor lak, chroom, rubber en leer; hoe ruw en metalig het is, zit in de vorm. */
export function maakFietsmateriaal() {
  const lampen = { value: 0 };
  const materiaal = new THREE.MeshStandardMaterial({ vertexColors: true });
  materiaal.onBeforeCompile = (shader) => {
    shader.uniforms.fietslicht = lampen;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 stof;\nvarying vec3 vStof;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStof = stof;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStof;\nuniform float fietslicht;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vStof.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStof.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vStof.z * fietslicht * 6.0;');
  };
  materiaal.customProgramCacheKey = () => 'fiets';
  return { materiaal, zetLicht: (sterkte: number) => void (lampen.value = sterkte) };
}

export type Fietsmateriaal = ReturnType<typeof maakFietsmateriaal>;
