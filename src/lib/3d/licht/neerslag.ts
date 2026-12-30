import * as THREE from 'three';
import type { Weer } from '@/services/ov/types';

const BEREIK = 44;
const HOOGTE = 26;
const DRUPPELS = 3500;
/** Zoveel hoeken kan de omtrek van een gebouw hebben. */
const DAKHOEKEN = 24;

const VERTEX = `
  attribute float einde;
  uniform float tijd, snelheid, streep, wind, dwarrel, vrij;
  uniform vec2 dak[${DAKHOEKEN}];
  uniform int dakhoeken;
  varying float vDekking;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  // Onder een dak valt niets: tel hoe vaak een lijn naar opzij de omtrek kruist.
  bool onderDak(vec2 p) {
    bool binnen = false;
    for (int i = 0; i < dakhoeken; i++) {
      vec2 a = dak[i], b = dak[i + 1 == dakhoeken ? 0 : i + 1];
      if ((a.y > p.y) != (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) binnen = !binnen;
    }
    return binnen;
  }
  void main() {
    vec3 maat = vec3(${BEREIK}.0, ${HOOGTE}.0, ${BEREIK}.0);
    vec3 plek = position * maat;
    plek.y -= tijd * snelheid * (0.85 + 0.3 * position.x);
    plek.x += tijd * wind + sin(tijd * 1.3 + position.z * 40.0) * dwarrel;
    plek.z += cos(tijd * 1.1 + position.x * 40.0) * dwarrel;
    plek = mod(plek - cameraPosition, maat) - maat * 0.5;
    plek += einde * vec3(-wind / snelheid, 1.0, 0.0) * streep;
    float afstand = length(plek.xz);
    vDekking = smoothstep(vrij, vrij + 2.0, afstand) * smoothstep(${BEREIK / 2}.0, ${BEREIK / 2 - 6}.0, afstand);
    if (onderDak(plek.xz + cameraPosition.xz)) vDekking = 0.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(plek + cameraPosition, 1.0);
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = `
  uniform vec3 kleur;
  uniform float sterkte;
  varying float vDekking;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    gl_FragColor = vec4(kleur, vDekking * sterkte);
  }`;

/** Elke druppel is een lijntje met een begin en een einde op dezelfde plek. */
function maakDruppels(): THREE.BufferGeometry {
  const zaad = new Float32Array(DRUPPELS * 6);
  const einde = new Float32Array(DRUPPELS * 2);
  for (let i = 0; i < DRUPPELS; i++) {
    const plek = [Math.random(), Math.random(), Math.random()];
    zaad.set([...plek, ...plek], i * 6);
    einde[i * 2 + 1] = 1;
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.BufferAttribute(zaad, 3));
  vorm.setAttribute('einde', new THREE.BufferAttribute(einde, 1));
  return vorm;
}

/** Regen of sneeuw in een blok dat met de camera meebeweegt. */
export function maakNeerslag() {
  const uniforms = {
    tijd: { value: 0 }, snelheid: { value: 14 }, streep: { value: 0.5 }, wind: { value: 0 }, dwarrel: { value: 0 },
    vrij: { value: 0 }, dakhoeken: { value: 0 }, dak: { value: Array.from({ length: DAKHOEKEN }, () => new THREE.Vector2()) },
    sterkte: { value: 0 }, kleur: { value: new THREE.Color('#c9d6ea') },
  };
  const vorm = maakDruppels();
  const materiaal = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, fog: false,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  const groep = new THREE.LineSegments(vorm, materiaal);
  groep.frustumCulled = false;
  groep.visible = false;
  groep.renderOrder = 5;

  return {
    groep,
    zetWeer(weer: Weer | null, lampen: number) {
      const sneeuw = weer?.neerslag === 'sneeuw';
      vorm.setDrawRange(0, Math.round(DRUPPELS * (0.3 + 0.7 * (weer?.sterkte ?? 0))) * 2);
      uniforms.snelheid.value = sneeuw ? 1.3 : 11;
      uniforms.streep.value = sneeuw ? 0.06 : 0.55;
      uniforms.dwarrel.value = sneeuw ? 0.5 : 0;
      uniforms.wind.value = (weer?.wind ?? 0) * (sneeuw ? 0.15 : 0.35);
      uniforms.sterkte.value = sneeuw ? 0.95 : 0.4;
      uniforms.kleur.value.set(sneeuw ? '#ffffff' : '#c9d6ea').multiplyScalar(1 - 0.35 * lampen);
    },
    /** Onder een perronkap valt de regen pas verderop. */
    zetVrij(meters: number) {
      uniforms.vrij.value = meters;
    },
    /** Binnen deze omtrek is het droog; de rest van de straat zie je door de ramen nat worden. */
    zetDak(omtrek: readonly (readonly [number, number])[]) {
      if (omtrek.length > DAKHOEKEN) throw new Error(`een dak heeft hooguit ${DAKHOEKEN} hoeken`);
      omtrek.forEach(([x, z], i) => uniforms.dak.value[i]!.set(x, z));
      uniforms.dakhoeken.value = omtrek.length;
    },
    zetTijd(seconden: number) {
      uniforms.tijd.value = seconden;
    },
  };
}
