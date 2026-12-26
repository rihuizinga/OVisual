import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { maakToeval } from '../basis/tekenvel';

const [TUSSEN_M, LAMP_M] = [0.1, 0.13];
const [KORT_M, LANG_M] = [0.8, 1.6];
/** Zo ver hangt het gordijn van het midden van het hek, aan de kant van de diepte. */
const BUITEN_M = 0.09;
const RAIL_M = 1.02;

export interface Draad {
  v: number;
  u: number;
  lang: number;
}

/** Draden langs een hek, om de tien centimeter en allemaal even anders van lengte. `inDiepte` zegt aan welke kant ze hangen. */
export function maakDraden(lijnen: readonly (readonly Punt[])[], inDiepte: (plek: Punt) => boolean): Draad[] {
  const toeval = maakToeval(2412);
  const draden: Draad[] = [];
  for (const lijn of lijnen) {
    for (let i = 1; i < lijn.length; i++) {
      const [a, b] = [lijn[i - 1]!, lijn[i]!];
      const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [rv, ru] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
      const kant = inDiepte([(a[0] + b[0]) / 2 - ru * 0.3, (a[1] + b[1]) / 2 + rv * 0.3]) ? 1 : -1;
      for (let weg = TUSSEN_M / 2; weg < lengte; weg += TUSSEN_M) {
        const [v, u] = [a[0] + rv * weg - ru * BUITEN_M * kant, a[1] + ru * weg + rv * BUITEN_M * kant];
        draden.push({ v, u, lang: KORT_M + toeval() * (LANG_M - KORT_M) });
      }
    }
  }
  return draden;
}

/** De diepte moet net zo worden opgeslagen als bij de rest van de wereld, anders verdwijnen de lampjes achter de vloerrand. */
const HOEKPUNT = `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float fase;
  uniform float tijd, hoogte;
  varying float vLicht;
  void main() {
    vec4 oog = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * oog;
    #include <logdepthbuf_vertex>
    // Ver weg wordt een lampje niet kleiner dan een beeldpunt, maar zwakker: anders flikkert het hele gordijn.
    float maat = 0.055 * projectionMatrix[1][1] * hoogte / max(-oog.z, 0.05);
    gl_PointSize = clamp(maat, 2.2, 30.0);
    float zwak = min(1.0, maat * maat / 4.8);
    float knipper = fase > 0.85 ? 0.45 + 0.55 * sin(tijd * (0.8 + fase) + fase * 180.0) : 1.0;
    vLicht = max(zwak, 0.45) * max(knipper, 0.12);
  }`;
const BEELDPUNT = `
  #include <logdepthbuf_pars_fragment>
  varying float vLicht;
  void main() {
    #include <logdepthbuf_fragment>
    float ver = length(gl_PointCoord - 0.5) * 2.0;
    float kern = smoothstep(0.55, 0.2, ver), gloed = smoothstep(1.0, 0.1, ver);
    // Een felle kern met een warme gloed eromheen; gewoon gemengd, want tegen een witte rand zie je opgeteld licht niet.
    gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.04), vec3(1.6, 1.0, 0.42), kern), max(kern, gloed * 0.6) * vLicht);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function lampjes(draden: readonly Draad[], top: number) {
  const toeval = maakToeval(99);
  const [plek, fase]: [number[], number[]] = [[], []];
  for (const { v, u, lang } of draden) {
    for (let ver = 0.06 + toeval() * 0.08; ver < lang; ver += LAMP_M) {
      plek.push(v, top - ver, u);
      fase.push(toeval());
    }
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('fase', new THREE.Float32BufferAttribute(fase, 1));
  const stof = new THREE.ShaderMaterial({
    vertexShader: HOEKPUNT, fragmentShader: BEELDPUNT, uniforms: { tijd: { value: 0 }, hoogte: { value: 600 } },
    transparent: true, depthWrite: false,
  });
  const punten = new THREE.Points(vorm, stof);
  const maat = new THREE.Vector2();
  punten.onBeforeRender = (tekenaar) => void (stof.uniforms.hoogte!.value = tekenaar.getDrawingBufferSize(maat).y / 2);
  punten.renderOrder = 5;
  return { punten, tijd: stof.uniforms.tijd! };
}

function snoeren(draden: readonly Draad[], top: number) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(draden.flatMap(({ v, u, lang }) => [v, top, u, v, top - lang, u]), 3));
  const stof = new THREE.LineBasicMaterial({ color: '#8d7a5c', transparent: true, opacity: 0.2, depthWrite: false });
  return new THREE.LineSegments(vorm, stof);
}

/** Gordijn van warme lampjes langs een hek: één tekenopdracht voor alle lampjes en één voor de draden. */
export function hangIjspegels(plaats: Bouwplaats, laag: Laag, draden: readonly Draad[], vloer: number, rustig: boolean) {
  const { punten, tijd } = lampjes(draden, vloer + RAIL_M);
  plaats.bewegers.push({
    laag, groep: new THREE.Group().add(snoeren(draden, vloer + RAIL_M), punten),
    ververs: (sec) => void (rustig || (tijd.value += sec)),
  });
}
