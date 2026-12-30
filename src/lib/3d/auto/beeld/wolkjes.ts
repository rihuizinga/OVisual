import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';

const MEEST = 160;
const ZWAARTE_MS2 = 9.8;

interface Vlokje {
  plek: THREE.Vector3;
  vaart: THREE.Vector3;
  /** Rook stijgt langzaam; water valt terug. */
  valt: boolean;
  leeft: number;
  duurt: number;
  groot: number;
  groeit: number;
}

/** De diepte hoort erbij: ons beeld meet die logaritmisch, en zonder deze regels valt alles achter de straat weg. */
const PUNT = `#include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float hoog; attribute float groot; attribute vec4 tint; varying vec4 vTint;
  void main() {
    vTint = tint;
    vec4 plek = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = groot * projectionMatrix[1][1] * hoog / max(0.3, -plek.z);
    gl_Position = projectionMatrix * plek;
    #include <logdepthbuf_vertex>
  }`;
const KLEUR = `#include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec4 vTint;
  void main() {
    #include <logdepthbuf_fragment>
    float rand = smoothstep(0.5, 0.12, length(gl_PointCoord - 0.5));
    if (rand * vTint.a < 0.01) discard;
    gl_FragColor = vec4(vTint.rgb, vTint.a * rand);
    #include <colorspace_fragment>
  }`;

/** De punten zelf: waar ze zijn, hoe groot en welke tint. */
function maakPunten() {
  const vorm = new THREE.BufferGeometry();
  const [plekken, maten, tinten] = [new Float32Array(MEEST * 3), new Float32Array(MEEST), new Float32Array(MEEST * 4)];
  vorm.setAttribute('position', new THREE.BufferAttribute(plekken, 3));
  vorm.setAttribute('groot', new THREE.BufferAttribute(maten, 1));
  vorm.setAttribute('tint', new THREE.BufferAttribute(tinten, 4));
  const hoog = { value: 400 };
  const stof = new THREE.ShaderMaterial({
    uniforms: { hoog }, vertexShader: PUNT, fragmentShader: KLEUR, transparent: true, depthWrite: false,
  });
  const beeld = new THREE.Points(vorm, stof);
  beeld.frustumCulled = beeld.visible = false;
  beeld.onBeforeRender = (tekenaar) => void (hoog.value = tekenaar.domElement.height / 2);
  return { vorm, stof, beeld, plekken, maten, tinten };
}

const loot = (breed: number) => (Math.random() - 0.5) * 2 * breed;

/** Rook en opspattend water, samen in één opdracht. Is er niets, dan kost het niets. */
export function maakWolkjes() {
  const { vorm, stof, beeld, plekken, maten, tinten } = maakPunten();
  let vlokjes: Vlokje[] = [];
  let rust = 0;

  const voeg = (nieuw: Vlokje) => void (vlokjes.length < MEEST && vlokjes.push({ ...nieuw }));

  return {
    beeld,
    /** De auto raakt het water. */
    spat({ x, y, z }: Plaats) {
      for (let i = 0; i < 130; i++) {
        voeg({
          plek: new THREE.Vector3(x + loot(1.3), y, z + loot(1.3)),
          vaart: new THREE.Vector3(loot(2.6), 2.5 + Math.random() * 5, loot(2.6)),
          valt: true, leeft: 0, duurt: 1.5, groot: 0.07 + Math.random() * 0.13, groeit: 0.12,
        });
      }
    },
    /** Een klap: even een stofwolk. */
    stoot({ x, y, z }: Plaats) {
      for (let i = 0; i < 12; i++) {
        voeg({
          plek: new THREE.Vector3(x + loot(0.6), y, z + loot(0.6)), vaart: new THREE.Vector3(loot(1.4), 0.4 + Math.random(), loot(1.4)),
          valt: false, leeft: 0, duurt: 0.9, groot: 0.3, groeit: 1.2,
        });
      }
    },
    /** Rook, hoe heviger hoe meer; `sterkte` van 0 tot 1. */
    rook({ x, y, z }: Plaats, sterkte: number, sec: number) {
      rust -= sec * sterkte;
      if (sterkte <= 0 || rust > 0) return;
      rust = 0.09;
      voeg({
        plek: new THREE.Vector3(x + loot(0.3), y, z + loot(0.3)),
        vaart: new THREE.Vector3(loot(0.25), 0.8 + Math.random() * 0.5, loot(0.25)),
        valt: false, leeft: 0, duurt: 2.2, groot: 0.35, groeit: 0.7,
      });
    },
    ververs(sec: number) {
      vlokjes = vlokjes.filter((een) => (een.leeft += sec) < een.duurt);
      vlokjes.forEach(({ plek, vaart, valt, leeft, duurt, groot, groeit }, i) => {
        if (valt) vaart.y -= ZWAARTE_MS2 * sec;
        plek.addScaledVector(vaart, sec);
        plek.toArray(plekken, i * 3);
        maten[i] = groot + groeit * leeft;
        const [licht, dekt] = valt ? [0.82, 0.6] : [0.42, 0.4];
        tinten.set([licht, licht, licht, dekt * (1 - leeft / duurt)], i * 4);
      });
      beeld.visible = vlokjes.length > 0;
      vorm.setDrawRange(0, vlokjes.length);
      for (const naam of ['position', 'groot', 'tint']) vorm.getAttribute(naam).needsUpdate = true;
    },
    opruimen() {
      vorm.dispose();
      stof.dispose();
    },
  };
}
export type Autowolkjes = ReturnType<typeof maakWolkjes>;
