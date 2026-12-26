import * as THREE from 'three';
import { BEGIN, BUIG, DIEPTE, pasFragmentAan, type Opties } from './shaders';
import type { Spoorbocht } from './spoorbocht';

export interface Buiging {
  bocht: Spoorbocht;
  /** Hoe ver de deuren rechts en links open zijn; daarna hetzelfde voor de deur van de conducteur. */
  deurstand: THREE.Vector4;
  /** Welke waarschuwingslampjes branden, in dezelfde volgorde. */
  deurlicht: THREE.Vector4;
  /** Aan welke kant een perron ligt: rechts en links. */
  perronkant: THREE.Vector2;
  /** 1 als de neus voorop rijdt, -1 als de staart dat doet. */
  richting: { value: number };
  /** Begin en eind van de deur van de conducteur, in meters vanaf de neus. */
  eigenDeur: THREE.Vector2;
}

function buig<T extends THREE.Material>(materiaal: T, buiging: Buiging, opties: Opties): T {
  const { bocht, deurstand, deurlicht, eigenDeur, perronkant, richting } = buiging;
  const soort = Object.entries(opties).filter(([, aan]) => aan).map(([naam]) => naam).join('-');
  materiaal.defines = {
    ...materiaal.defines,
    ...(opties.deuren && { DEUREN: '' }), ...(opties.masker && { MASKER: '' }),
    ...((opties.wand || opties.stof) && { PATROON: '' }), ...(opties.stof && { STOF: '' }), ...(opties.vlek && { VLEK: '' }),
  };
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      spoor: { value: bocht.punten }, stap: { value: bocht.stap }, masker: { value: opties.masker },
      deurstand: { value: deurstand }, deurlicht: { value: deurlicht }, eigenDeur: { value: eigenDeur },
      perronkant: { value: perronkant }, richting,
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
  const deel = new THREE.InstancedMesh(vorm, buig(materiaal, buiging, { eigenKleur: true, stof: true }), Math.max(1, aantal));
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
