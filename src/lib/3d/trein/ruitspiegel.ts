import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import type { TreinPlek } from './vorm/spoorbocht';

const MAAT_PX = 256;
/** Pas als de speler zo ver gelopen is, kijken we opnieuw rond. */
const VERPLAATST_M = 2.5;
/** Zo snel verschijnt of verdwijnt het spiegelbeeld, in delen per seconde. */
const PER_SEC = 0.7;
/** Zo ver binnen de wanden spiegelen we, vanaf het midden van de coupé: opzij, omlaag en omhoog. */
const [OPZIJ_M, OMLAAG_M, OMHOOG_M] = [1.3, 1.45, 0.75];
const OOG_M = 1.4;

/** De ruit laat de coupé zien. Het beeld is rondom opgenomen; de weg langs de wanden zet elke stoel op de goede plek. */
export const SPIEGELRUIT = `
  varying vec3 vWereld;
  uniform samplerCube spiegel;
  uniform float spiegelkracht;
  uniform vec3 spiegelplek;
  uniform vec2 spiegelas;
  vec3 naarCoupe(vec3 v) { return vec3(dot(v.xz, spiegelas), v.y, dot(v.xz, vec2(-spiegelas.y, spiegelas.x))); }
  vec3 spiegelbeeld(vec3 normaal) {
    vec3 oog = naarCoupe(cameraPosition - spiegelplek);
    vec3 ruit = naarCoupe(vWereld - spiegelplek);
    vec3 n = naarCoupe(normaal);
    // Alleen van binnenuit, in de zijwand en in je eigen coupé.
    if (spiegelkracht <= 0.0 || abs(oog.z) > 1.5 || abs(n.z) < 0.7 || abs(ruit.x) > 25.0) return vec3(0.0);
    vec3 straal = reflect(normalize(ruit - oog), n);
    float opzij = (sign(straal.z) * ${OPZIJ_M} - ruit.z) / (abs(straal.z) < 0.001 ? 0.001 : straal.z);
    float hoogte = ((straal.y > 0.0 ? ${OMHOOG_M} : -${OMLAAG_M}) - ruit.y) / (abs(straal.y) < 0.001 ? 0.001 : straal.y);
    vec3 raak = ruit + straal * max(0.05, min(opzij, hoogte > 0.0 ? hoogte : opzij));
    vec3 heen = vec3(spiegelas.x * raak.x - spiegelas.y * raak.z, raak.y, spiegelas.y * raak.x + spiegelas.x * raak.z);
    float schuin = pow(1.0 - abs(dot(normalize(ruit - oog), n)), 3.0);
    return textureCube(spiegel, heen).rgb * spiegelkracht * (0.065 + 0.6 * schuin);
  }`;

/** Een speler die nog dichtbij de vorige opname staat, ziet geen verschil. */
export const moetOpnieuw = (vorige: TreinPlek | null, nu: TreinPlek) =>
  !vorige || Math.abs(vorige.langs - nu.langs) > VERPLAATST_M || Math.abs(vorige.hoogte - nu.hoogte) > 1;

export interface Spiegelstand {
  /** Hoe donker het buiten is, van 0 tot 1. */
  donker: number;
  /** Midden van het gangpad bij de speler, op de vloer. */
  lokaal: TreinPlek;
  naarWereld: (plek: TreinPlek) => Plaats;
  /** Richting van de trein, van neus naar achter. */
  as: [dx: number, dz: number];
}

function maakKijker() {
  const doelen = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(MAAT_PX, { type: THREE.HalfFloatType }));
  const camera = new THREE.CubeCamera(0.2, 60, doelen[0]!);
  return { doelen, camera };
}

type Doek = { renderer: THREE.WebGLRenderer; scene: THREE.Object3D };

/** Neemt één kant van de coupé op, zonder de ruiten zelf. */
function neemKantOp(
  { doelen, camera }: ReturnType<typeof maakKijker>, [achter, kant]: [number, number], glas: THREE.Object3D, { renderer, scene }: Doek,
) {
  const [oud, schaduw] = [renderer.getRenderTarget(), renderer.shadowMap.autoUpdate];
  if (camera.coordinateSystem !== renderer.coordinateSystem) {
    camera.coordinateSystem = renderer.coordinateSystem;
    camera.updateCoordinateSystem();
  }
  camera.updateMatrixWorld(true);
  glas.visible = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(doelen[achter]!, kant);
  renderer.render(scene, camera.children[kant] as THREE.PerspectiveCamera);
  renderer.setRenderTarget(oud);
  renderer.shadowMap.autoUpdate = schaduw;
  glas.visible = true;
}

/** In een donkere tunnel zie je jezelf en de coupé in de ruit. We nemen dat beeld op in zes beelden, één kant per keer. */
export function maakRuitspiegel(ruiten: () => THREE.Object3D) {
  const uniforms = {
    spiegel: { value: null as THREE.Texture | null }, spiegelkracht: { value: 0 },
    spiegelplek: { value: new THREE.Vector3() }, spiegelas: { value: new THREE.Vector2(1, 0) },
  };
  let kijker: ReturnType<typeof maakKijker> | null = null;
  let opname: TreinPlek | null = null;
  let vorige: TreinPlek | null = null;
  let getoond: TreinPlek | null = null;
  let [kant, achter] = [0, 0];

  /** Zonder spiegelbeeld kosten de opnames alleen geheugen: zes megabyte. */
  function vergeet() {
    kijker?.doelen.forEach((doel) => doel.dispose());
    [kijker, opname, vorige, getoond, uniforms.spiegel.value] = [null, null, null, null, null];
  }

  /** De trein rijdt; het beeld hoort bij een plek in de trein en rijdt mee. */
  function volg({ naarWereld, as }: Spiegelstand) {
    if (!getoond) return;
    const { x, y, z } = naarWereld(getoond);
    uniforms.spiegelplek.value.set(x, y + OOG_M, z);
    uniforms.spiegelas.value.set(...as);
  }

  return {
    uniforms,
    /** Elk beeld, voor het tekenen. Kost alleen iets in het donker, en dan alleen als je verder loopt. */
    stap(sec: number, doek: Doek, stand: Spiegelstand) {
      const { value } = uniforms.spiegelkracht;
      const doel = uniforms.spiegel.value ? stand.donker : 0;
      uniforms.spiegelkracht.value = value + Math.min(Math.abs(doel - value), sec * PER_SEC) * Math.sign(doel - value);
      volg(stand);
      if (stand.donker <= 0) {
        if (kijker && uniforms.spiegelkracht.value === 0) vergeet();
        return;
      }
      kijker ??= maakKijker();
      if (!opname) {
        if (!moetOpnieuw(vorige, stand.lokaal)) return;
        [opname, vorige, kant] = [stand.lokaal, stand.lokaal, 0];
      }
      const { x, y, z } = stand.naarWereld(opname);
      kijker.camera.position.set(x, y + OOG_M, z);
      neemKantOp(kijker, [achter, kant], ruiten(), doek);
      if (++kant < 6) return;
      uniforms.spiegel.value = kijker.doelen[achter]!.texture;
      [getoond, opname, achter] = [opname, null, 1 - achter];
      volg(stand);
    },
    /** Terug naar gewoon glas, bijvoorbeeld als de trein in een ander station komt en alle plekken veranderen. */
    uit() {
      uniforms.spiegelkracht.value = 0;
      vergeet();
    },
    opruimen: vergeet,
  };
}

export type Ruitspiegel = ReturnType<typeof maakRuitspiegel>;
