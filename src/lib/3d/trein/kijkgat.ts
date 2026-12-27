import * as THREE from 'three';

/** Waar de camera en je personage zijn; elke trein leest dezelfde waarden. */
const waarden = { kijkOog: { value: new THREE.Vector3() }, kijkIk: { value: new THREE.Vector3() }, kijkAan: { value: 0 } };

/** Zo hoog boven je voeten ligt het midden van je lijf. */
const MIDDEN_M = 1;

/** Laat weg wat tussen de camera en je personage staat. Null als je niet in een trein loopt. */
export function zetKijkgat(oog: THREE.Vector3 | null, ik?: Readonly<{ x: number; y: number; z: number }>) {
  waarden.kijkAan.value = oog && ik ? 1 : 0;
  if (!oog || !ik) return;
  waarden.kijkOog.value.copy(oog);
  waarden.kijkIk.value.set(ik.x, ik.y + MIDDEN_M, ik.z);
}

const HOEK = `varying vec3 vKijk;
void main() {`;

/**
 * Een kegel van de camera naar je lijf blijft vrij, en ook een staand vlak dat bijna tegen de camera zit. De vloer waar je op staat ligt
 * altijd buiten die kegel. De rand is een fijn patroon: dat kost geen extra tekenopdracht.
 */
const GAT = `
  uniform vec3 kijkOog;
  uniform vec3 kijkIk;
  uniform float kijkAan;
  varying vec3 vKijk;
  void main() {
    if (kijkAan > 0.5) {
      vec3 lijn = kijkIk - kijkOog;
      float lengte = max(length(lijn), 0.01);
      vec3 heen = lijn / lengte;
      vec3 plek = vKijk - kijkOog;
      float ver = dot(plek, heen);
      vec3 naast = plek - heen * ver;
      float deel = clamp(ver / lengte, 0.0, 1.0);
      // Alles valt weg langs dezelfde zichtlijnen, zodat er geen rand van iets verderop blijft staan; vlak voor de camera iets ruimer.
      float dichtbij = 0.14 * max(0.0, 1.0 - 4.0 * deel);
      vec2 rand = vec2(length(naast.xz) / (dichtbij + 0.5 * deel), abs(naast.y) / (dichtbij + 0.96 * deel));
      float buiten = max(length(rand), step(lengte - 0.3, ver) * 2.0);
      vec3 kant = normalize(cross(dFdx(vKijk), dFdy(vKijk)));
      float staand = 1.0 - smoothstep(0.6, 0.8, abs(kant.y));
      #ifdef USE_COLOR
        // Een gele stang gaat over zijn hele hoogte weg: een halve stang lijkt afgezaagd. Gele randen op de treden blijven.
        if ((staand > 0.5 || vKijk.y > kijkIk.y - 0.6) && vColor.r > 0.5 && vColor.g > 0.25 && vColor.b < 0.12) {
          vec2 vlakHeen = normalize(lijn.xz);
          float vlakVer = dot(plek.xz, vlakHeen) / max(length(lijn.xz), 0.01);
          float vlakNaast = length(plek.xz - vlakHeen * dot(plek.xz, vlakHeen));
          if (vlakVer > 0.0 && vlakVer < 0.9 && vlakNaast < 0.14 * max(0.0, 1.0 - 4.0 * vlakVer) + 0.5 * vlakVer) discard;
        }
      #endif
      buiten = min(buiten, mix(2.0, length(plek) / 0.75, staand));
      #ifdef KIJKWAND
        // Een dwarse wand gaat in zijn geheel weg: een rond gat erin leest als een patrijspoort. Traptreden onder je blijven staan.
        bool dwars = abs(dot(kant.xz, normalize(heen.xz))) > 0.75;
        if (dwars && ver < lengte - 0.3 && vKijk.y > kijkIk.y - 0.75) discard;
      #endif
      #ifdef KIJKLAMP
        // Een lamp is fel: laat daar geen stralende rand van staan.
        buiten *= 0.35;
      #endif
      float korrel = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (buiten < 0.95 + 0.05 * korrel) discard;
    }`;

/**
 * Voegt het gat toe aan een materiaal van de binnenkant. Een dwarse wand verdwijnt helemaal, en een lamp ruimer dan de rest.
 * Het buigen langs het spoor zit al in `transformed`.
 */
export function maakKijkgat(shader: THREE.WebGLProgramParametersWithUniforms, soort: 'WAND' | 'LAMP' | null = null) {
  Object.assign(shader.uniforms, waarden);
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', HOEK)
    .replace('#include <project_vertex>', '#include <project_vertex>\nvKijk = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', soort ? `#define KIJK${soort}\n${GAT}` : GAT);
}
