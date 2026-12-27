import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';

const STUKKEN = 10;
/** Een strakke lijn hangt haast niet door, een losse wel, maar nooit over de grond. */
const DOORHANG = 0.35;

const BOCHT = /* glsl */ `
  float t = position.y;
  vec3 langs = eind - begin;
  float ver = length(langs);
  float zak = min(min(begin.y, eind.y) * 0.8, ${DOORHANG.toFixed(2)} * max(0.0, 1.5 - ver));
  vec3 as = normalize(langs + vec3(1.0e-4));
  vec3 zij = normalize(vec3(-as.z, 0.0, as.x) + vec3(1.0e-5));
  vec3 op = cross(zij, as);
  vec3 transformed = begin + langs * t - vec3(0.0, 4.0 * t * (1.0 - t) * zak, 0.0) + (zij * position.x + op * position.z) * 0.006;`;

/** Alle hondenlijnen samen in één tekenopdracht, van de hand naar de halsband. */
export function maakLijnen(meeste: number) {
  const buis = new THREE.CylinderGeometry(1, 1, 1, 5, STUKKEN, true).translate(0, 0.5, 0);
  const vorm = new THREE.InstancedBufferGeometry();
  vorm.index = buis.index;
  for (const naam of ['position', 'normal']) vorm.setAttribute(naam, buis.getAttribute(naam));
  const punten = () => new THREE.InstancedBufferAttribute(new Float32Array(meeste * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const [begin, eind] = [punten(), punten()];
  vorm.setAttribute('begin', begin).setAttribute('eind', eind);
  vorm.instanceCount = 0;
  const materiaal = new THREE.MeshStandardMaterial({ color: '#7d1f1c', roughness: 0.8 });
  materiaal.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 begin;\nattribute vec3 eind;')
      .replace('#include <begin_vertex>', BOCHT);
  };
  materiaal.customProgramCacheKey = () => 'hondenlijn';
  const mesh = new THREE.Mesh(vorm, materiaal);
  mesh.frustumCulled = false;
  return {
    mesh,
    begin: () => void (vorm.instanceCount = 0),
    voeg(hand: Plaats, hals: Plaats) {
      const i = vorm.instanceCount++;
      begin.setXYZ(i, hand.x, hand.y, hand.z);
      eind.setXYZ(i, hals.x, hals.y, hals.z);
    },
    klaar() {
      mesh.visible = vorm.instanceCount > 0;
      begin.needsUpdate = eind.needsUpdate = true;
    },
    opruimen() {
      vorm.dispose();
      buis.dispose();
      materiaal.dispose();
    },
  };
}
