import * as THREE from 'three';
import { PUNTEN, type Spoorbocht } from './spoorbocht';

/** Buigt elke vorm langs het spoor. Ook losse stoelen: eerst op hun plek in de rechte trein, dan pas de bocht in. */
const BUIG = `
  uniform vec4 spoor[${PUNTEN}];
  uniform float stap;
  #ifdef DEUREN
    uniform vec4 deurstand;
    uniform vec4 deurlicht;
    uniform vec2 eigenDeur;
    attribute vec3 beweeg;
  #endif
  #ifdef MASKER
    varying vec2 vMasker;
    varying float vBlad;
    varying float vOpen;
  #endif
  vec4 plekOpSpoor(float langs) {
    float deel = clamp(langs / stap, 0.0, ${(PUNTEN - 1.001).toFixed(3)});
    int i = int(deel);
    vec4 plek = mix(spoor[i], spoor[i + 1], deel - float(i));
    return vec4(plek.xy, normalize(plek.zw));
  }
  vec3 draai(vec3 v, vec2 d) {
    return vec3(d.x * v.x - d.y * v.z, v.y, d.y * v.x + d.x * v.z);
  }`;

const BEGIN = `void main() {
  mat4 zetting = mat4(1.0);
  #ifdef USE_INSTANCING
    zetting = instanceMatrix;
    #undef USE_INSTANCING
  #endif
  vec3 recht = (zetting * vec4(position, 1.0)).xyz;
  #ifdef DEUREN
    // De deur van de conducteur beweegt los van de rest.
    bool eigen = recht.x > eigenDeur.x && recht.x < eigenDeur.y;
    vec2 standen = eigen ? deurstand.zw : deurstand.xy;
    vec2 lichten = eigen ? deurlicht.zw : deurlicht.xy;
    float open = beweeg.z > 0.0 ? standen.x : standen.y;
    // Een lampje schuift nergens heen; brandt het niet, dan valt het samen tot niets.
    if (beweeg.z != 0.0 && beweeg.xy == vec2(0.0) && (beweeg.z > 0.0 ? lichten.x : lichten.y) < 0.5) recht = vec3(0.0);
    // Een deur komt eerst naar buiten en schuift dan opzij.
    recht.z += beweeg.y * smoothstep(0.0, 0.2, open);
    recht.x += beweeg.x * smoothstep(0.12, 1.0, open);
  #endif
  #ifdef MASKER
    vMasker = uv;
    vBlad = 0.0;
    vOpen = 0.0;
    #ifdef DEUREN
      vBlad = abs(beweeg.z);
      vOpen = vBlad * open;
    #endif
  #endif
  vec4 opSpoor = plekOpSpoor(recht.x);`;

/** Leest een kleine tekening zonder vaagheid: elk vlakje egaal, met een zachte rand van een half vlakje. */
const SCHERP = `
  vec4 scherp(sampler2D beeld, vec2 plek) {
    vec2 maat = vec2(textureSize(beeld, 0));
    vec2 p = plek * maat - 0.5;
    vec2 hoek = floor(p);
    vec2 deel = smoothstep(0.25, 0.75, p - hoek);
    return textureGrad(beeld, (hoek + deel + 0.5) / maat, dFdx(plek), dFdy(plek));
  }`;

/**
 * Vlakken die je precies van opzij ziet, zoals een plafond op ooghoogte, prikten bij de rand als stipjes door de wand:
 * de diepte werd buiten het vlak berekend. `centroid` houdt dat meetpunt erbinnen.
 */
const DIEPTE = `
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
    centroid varying float vFragDepth;
    varying float vIsPerspective;
  #endif`;

/** In volle zon bleekt de filmkleur alles uit; met een diepere lak blijft NS-geel geel en NS-blauw blauw. */
const LAK = `
  float grijs = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = max(vec3(0.0), mix(vec3(grijs), diffuseColor.rgb, 1.12)) * 0.62;
  if (donkereRuit) diffuseColor.rgb = vec3(0.012, 0.016, 0.02);`;

export interface Buiging {
  bocht: Spoorbocht;
  /** Hoe ver de deuren rechts en links open zijn; daarna hetzelfde voor de deur van de conducteur. */
  deurstand: THREE.Vector4;
  /** Welke waarschuwingslampjes branden, in dezelfde volgorde. */
  deurlicht: THREE.Vector4;
  /** Begin en eind van de deur van de conducteur, in meters vanaf de neus. */
  eigenDeur: THREE.Vector2;
}

interface Opties {
  deuren?: boolean;
  /** Rood is glas, blauw is een deuropening. */
  masker?: THREE.Texture;
  /** Laat licht de eigen kleur houden, voor een verlichte ruimte. */
  eigenKleur?: boolean;
  /** Buitenkant met de tekening erop. */
  lak?: boolean;
  /** Glas spiegelt sterker als je er schuin op kijkt. */
  glas?: boolean;
}

function pasFragmentAan(shader: THREE.WebGLProgramParametersWithUniforms, { eigenKleur, glas, masker, lak }: Opties) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <logdepthbuf_pars_fragment>', `${DIEPTE}
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
        uniform float logDepthBufFC;
      #endif`)
    .replace('#include <common>', `#include <common>
      #ifdef MASKER
        uniform sampler2D masker;
        varying vec2 vMasker;
        varying float vBlad;
        varying float vOpen;
      #endif
      ${SCHERP}`)
    .replace('void main() {', `void main() {
      #ifdef MASKER
        vec4 gat = scherp(masker, vMasker);
        // Achter een opengeschoven deur zit de wand van de trein: dan is de ruit donker in plaats van doorzichtig.
        bool donkereRuit = gat.r > 0.5 && vOpen > 0.12;
        if ((gat.r > 0.5 && !donkereRuit) || (vBlad < 0.5 && gat.b > 0.5)) discard;
      #endif`);
  if (masker) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        diffuseColor *= scherp(map, vMapUv);
      #endif
      ${lak ? LAK : ''}`);
  }
  if (lak) {
    // Lak glanst, maar kaatst de zon niet zo fel dat de kleur verdwijnt.
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor *= 0.45;`);
  }
  if (eigenKleur) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      totalEmissiveRadiance *= diffuseColor.rgb;`);
  }
  if (glas) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float schuin = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
      diffuseColor.a = min(1.0, diffuseColor.a + 0.6 * schuin);
      #include <opaque_fragment>`);
  }
}

function buig<T extends THREE.Material>(materiaal: T, { bocht, deurstand, deurlicht, eigenDeur }: Buiging, opties: Opties): T {
  const soort = Object.entries(opties).filter(([, aan]) => aan).map(([naam]) => naam).join('-');
  materiaal.defines = {
    ...materiaal.defines, ...(opties.deuren && { DEUREN: '' }), ...(opties.masker && { MASKER: '' }),
  };
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      spoor: { value: bocht.punten }, stap: { value: bocht.stap }, masker: { value: opties.masker },
      deurstand: { value: deurstand }, deurlicht: { value: deurlicht }, eigenDeur: { value: eigenDeur },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${BUIG}`)
      .replace('#include <logdepthbuf_pars_vertex>', DIEPTE)
      .replace('void main() {', BEGIN)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = draai(mat3(zetting) * objectNormal, opSpoor.zw);`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(opSpoor.x, recht.y, opSpoor.y) + draai(vec3(0.0, 0.0, recht.z), opSpoor.zw);`);
    pasFragmentAan(shader, opties);
  };
  materiaal.customProgramCacheKey = () => `trein-${soort}`;
  return materiaal;
}

/** Een onderdeel van de trein dat met het spoor meebuigt, met een schaduw die dat ook doet. */
export function maakDeel(
  vorm: THREE.BufferGeometry, materiaal: THREE.Material, buiging: Buiging, opties: Opties & { schaduw?: boolean } = {},
): THREE.Mesh {
  const { schaduw, ...rest } = opties;
  const deel = new THREE.Mesh(vorm, buig(materiaal, buiging, rest));
  zetSchaduw(deel, buiging, rest, schaduw);
  return deel;
}

export function maakReeks(vorm: THREE.BufferGeometry, materiaal: THREE.Material, aantal: number, buiging: Buiging): THREE.InstancedMesh {
  const deel = new THREE.InstancedMesh(vorm, buig(materiaal, buiging, { eigenKleur: true }), Math.max(1, aantal));
  zetSchaduw(deel, buiging, {}, false);
  return deel;
}

function zetSchaduw(deel: THREE.Mesh, buiging: Buiging, opties: Opties, schaduw = false) {
  deel.receiveShadow = true;
  deel.castShadow = schaduw;
  // De grafische kaart buigt de vorm, dus een tik op de rechte vorm zou ernaast zitten.
  deel.raycast = () => {};
  if (!schaduw) return;
  const { map, alphaTest } = deel.material as THREE.MeshStandardMaterial;
  const diep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: alphaTest ? map : null, alphaTest });
  deel.customDepthMaterial = buig(diep, buiging, { deuren: opties.deuren, masker: opties.masker });
}

/** Verlichte binnenkant: kleur per punt, en een eigen gloed die `zetGloed` bij donker opvoert. */
export function binnenmateriaal(ruw = 0.75): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: ruw, emissive: '#fff1da', emissiveIntensity: 0.6, envMapIntensity: 0.25, side: THREE.DoubleSide,
    userData: { gloed: 0.6 },
  });
}
