import * as THREE from 'three';
import { BOT } from '../vorm/skelet';
import { BOTBLAD } from './bladen';

/** Links, rechts en het hele lijf: drie vlakjes per persoon, plat op de grond. */
const [LINKS, RECHTS, LIJF] = [0, 1, 2];

const PLEK = /* glsl */ `
attribute float wie;
uniform highp sampler2D uBotten;
varying vec3 vVlek;
vec3 zool(int bot, vec3 p, int nr) {
  vec4 q = vec4(p, 1.0);
  return vec3(
    dot(texelFetch(uBotten, ivec2(bot * 3, nr), 0), q),
    dot(texelFetch(uBotten, ivec2(bot * 3 + 1, nr), 0), q),
    dot(texelFetch(uBotten, ivec2(bot * 3 + 2, nr), 0), q));
}
void main() {
  int nr = int(wie + 0.5);
  vec4 grond = texelFetch(uBotten, ivec2(${BOTBLAD.blaas}, nr), 0);
  vec3 hielL = zool(${BOT.voetL}, vec3(-0.09, 0.0, 0.06), nr), teenL = zool(${BOT.voetL}, vec3(-0.09, 0.0, -0.17), nr);
  vec3 hielR = zool(${BOT.voetR}, vec3(0.09, 0.0, 0.06), nr), teenR = zool(${BOT.voetR}, vec3(0.09, 0.0, -0.17), nr);
  float tilL = min(hielL.y, teenL.y) - grond.y, tilR = min(hielR.y, teenR.y) - grond.z;
  bool lijf = position.y > 1.5, rechts = position.y > 0.5;
  vec3 hiel = rechts ? hielR : hielL, teen = rechts ? teenR : teenL;
  vec2 langs = normalize(teen.xz - hiel.xz + vec2(1.0e-5));
  float maat = lijf ? 0.36 : 0.5 * length(teen - hiel) + 0.15;
  vec2 midden = lijf ? 0.25 * (hielL.xz + teenL.xz + hielR.xz + teenR.xz) : 0.5 * (hiel.xz + teen.xz);
  float vloer = lijf ? min(grond.y, grond.z) : rechts ? grond.z : grond.y;
  float til = lijf ? min(tilL, tilR) : rechts ? tilR : tilL;
  vVlek = vec3(position.xz, (lijf ? 0.3 : 0.55) * (1.0 - smoothstep(0.0, lijf ? 0.5 : 0.16, til))
    * smoothstep(-0.3, -0.12, til));
  vec2 opzij = vec2(-langs.y, langs.x) * (lijf ? 1.0 : 0.72);
`;

const TEKEN = /* glsl */ `
#include <color_fragment>
diffuseColor.a = vVlek.z * (1.0 - smoothstep(0.3, 1.0, length(vVlek.xy)));
`;

/** Zachte donkere vlek waar iemand de vloer raakt; hij verdwijnt zodra een voet loskomt of over een rand hangt. */
export function maakContactmateriaal(botten: THREE.IUniform): THREE.MeshBasicMaterial {
  const materiaal = new THREE.MeshBasicMaterial({ color: '#0d0b12', transparent: true, depthWrite: false, side: THREE.DoubleSide });
  materiaal.polygonOffset = true;
  materiaal.polygonOffsetFactor = materiaal.polygonOffsetUnits = -2;
  materiaal.onBeforeCompile = (schilder) => {
    schilder.uniforms.uBotten = botten;
    schilder.vertexShader = schilder.vertexShader
      .replace('void main() {', PLEK)
      .replace(
        '#include <begin_vertex>',
        'vec2 op = midden + (langs * position.z + opzij * position.x) * maat;\nvec3 transformed = vec3(op.x, vloer + 0.008, op.y);',
      );
    schilder.fragmentShader = schilder.fragmentShader
      .replace('void main() {', 'varying vec3 vVlek;\nvoid main() {')
      .replace('#include <color_fragment>', TEKEN);
  };
  materiaal.customProgramCacheKey = () => 'personagecontact';
  return materiaal;
}

export function maakContactvorm(): THREE.BufferGeometry {
  const plekken: number[] = [];
  const index: number[] = [];
  for (const soort of [LINKS, RECHTS, LIJF]) {
    const n = plekken.length / 3;
    plekken.push(-1, soort!, -1, 1, soort!, -1, 1, soort!, 1, -1, soort!, 1);
    index.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setIndex(index);
  return vorm;
}
