import * as THREE from 'three';
import { BEGIN, BUIG, DIEPTE, pasFragmentAan, type Opties } from './shaders';
import { voegTreingatToe } from '../../materiaal/doorkijk';
import type { Ruitspiegel } from '../ruitspiegel';
import type { Spoorbocht } from './spoorbocht';

export interface Buiging {
  bocht: Spoorbocht;
  /** Per deur, geteld vanaf de neus van de hele trein: hoe ver hij open is, en of zijn waarschuwingslampje brandt. */
  deuren: THREE.Vector2[];
  /** Aan welke kant een perron ligt: rechts en links. */
  perronkant: THREE.Vector2;
  /** 1 als de neus voorop rijdt, -1 als de staart dat doet. */
  richting: { value: number };
  /** Het spiegelbeeld van de coupé in de ruiten. */
  spiegel?: Ruitspiegel['uniforms'];
}

function buig<T extends THREE.Material>(materiaal: T, buiging: Buiging, opties: Opties): T {
  const { bocht, deuren, perronkant, richting, spiegel } = buiging;
  const soort = Object.entries(opties).filter(([, aan]) => aan).map(([naam]) => naam).join('-');
  materiaal.defines = {
    ...materiaal.defines,
    ...(opties.deuren && { DEUREN: '' }), ...(opties.masker && { MASKER: '' }),
    ...((opties.wand || opties.stof || opties.hout) && { PATROON: '' }), ...(opties.stof && { STOF: '' }), ...(opties.vlek && { VLEK: '' }),
    ...(opties.aard && { AARD: '' }),
  };
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      spoor: { value: bocht.punten }, stap: { value: bocht.stap }, masker: { value: opties.masker },
      lakVakjes: { value: (opties.lak ?? opties.los)?.vakjes }, lakKleuren: { value: (opties.lak ?? opties.los)?.kleuren },
      deuren: { value: deuren }, perronkant: { value: perronkant }, richting, ...(opties.glas && spiegel),
    });
    if (opties.glas) {
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'varying vec3 vWereld;\nvoid main() {')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWereld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${BUIG}`)
      .replace('#include <logdepthbuf_pars_vertex>', DIEPTE)
      .replace('void main() {', BEGIN)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = draai(mat3(zetting) * objectNormal, opSpoor.zw);`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(opSpoor.x, recht.y, opSpoor.y) + draai(vec3(0.0, 0.0, recht.z), opSpoor.zw);`);
    pasFragmentAan(shader, opties);
    // Wat tussen de camera en je personage staat, valt weg: binnen als je er loopt, en ook de buitenwand als je uitstapt.
    // De schaduw houdt zijn vorm.
    if (opties.glas || materiaal instanceof THREE.MeshDepthMaterial) return;
    voegTreingatToe(shader, opties.wand ? 'WAND' : opties.kop ? 'LAMP' : null);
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
  const deel = new THREE.InstancedMesh(vorm, buig(materiaal, buiging, { eigenKleur: true, stof: true, aard: true }), Math.max(1, aantal));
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

/** Zo sterk schijnen de lampen op de wanden, en op wie er zit. */
export const LAMPLICHT = 0.6;

/** Verlichte binnenkant: kleur per punt, en een eigen gloed die `zetGloed` bij donker opvoert. */
export function binnenmateriaal(ruw = 0.75): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: ruw, emissive: '#fff0dc', emissiveIntensity: LAMPLICHT, envMapIntensity: 0.25, side: THREE.DoubleSide,
    userData: { gloed: LAMPLICHT },
  });
}
