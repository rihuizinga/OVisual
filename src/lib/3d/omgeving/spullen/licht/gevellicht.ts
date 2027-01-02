import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { perVak } from '../../vakken';
import { voltooi, type Werk } from '../../../navigatie/werk';
import type { Golf } from '../../straat/hoogte/golf';
import type { Gevelrand } from '../../straat/kaart/gevelranden';
import { toeval } from '../../pand/uiterlijk/toeval';
import { GRONDLICHT } from './lichtplas';
import { bijGevels, naastLamp } from './deelLicht';

/** Zo ver valt het licht uit de ramen op straat. */
const DIEP_M = 9;
/** Over deze afstand gaat het licht van het ene huis over in dat van het volgende. */
const RAND_M = 1.5;
const HOGER_M = 0.028;
/** Veel zwakker dan een lantaarn. */
const FELHEID = 2.4;
/** Niet elk huis heeft evenveel lampen aan. */
const [MINSTENS, VERSCHIL] = [0.35, 0.65];

const VERTEX = `
  attribute vec4 plek;
  varying vec4 vPlek;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vPlek = plek;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = `
  varying vec4 vPlek;
  uniform float sterkte;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float zij = smoothstep(0.0, ${(2 * RAND_M).toFixed(1)}, vPlek.x) * smoothstep(0.0, ${(2 * RAND_M).toFixed(1)}, vPlek.y - vPlek.x);
    float ver = 1.0 - vPlek.z;
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.64) * zij * ver * ver * vPlek.w * sterkte, 1.0);
  }`;

/** Zo breed is een vak met gevels. */
const VAK_M = 160;

function maakVorm(gevels: readonly Gevelrand[], golf: Golf, lampen: readonly Punt[]): THREE.BufferGeometry {
  const [punten, plekken, index]: [number[], number[], number[]] = [[], [], []];
  gevels.forEach(({ a, b, buiten: [nx, nz] }, i) => {
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const [begin, kracht] = [punten.length / 3, (MINSTENS + VERSCHIL * toeval('gevellicht', i)) * naastLamp(a, b, lampen)];
    for (const [langs, dwars] of [[-RAND_M, 0], [lengte + RAND_M, 0], [lengte + RAND_M, 1], [-RAND_M, 1]] as const) {
      const punt: Punt = [a[0] + rx * langs + nx * dwars * DIEP_M, a[1] + rz * langs + nz * dwars * DIEP_M];
      punten.push(punt[0], golf.hoogte(punt, HOGER_M), punt[1]);
      plekken.push(langs + RAND_M, lengte + 2 * RAND_M, dwars, kracht);
    }
    index.push(begin, begin + 1, begin + 2, begin, begin + 2, begin + 3);
  });
  return new THREE.BufferGeometry().setIndex(index)
    .setAttribute('position', new THREE.Float32BufferAttribute(punten, 3))
    .setAttribute('plek', new THREE.Float32BufferAttribute(plekken, 4));
}

/**
 * 's Avonds valt er zacht licht uit de ramen op straat, langs elke gevel. In vakken, zodat wat achter je ligt niet meedoet,
 * en pas gemaakt als het donker wordt.
 */
export function maakGevellicht(gevels: () => Werk<readonly Gevelrand[]>, golf: Golf, lampen: () => readonly Punt[]) {
  const groep = new THREE.Group();
  const materiaal = new THREE.ShaderMaterial({
    uniforms: { sterkte: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, ...GRONDLICHT,
  });
  let vormen: THREE.BufferGeometry[] | null = null;
  function* bereid(): Werk<void> {
    if (vormen) return;
    const plekken = lampen();
    const vakken = perVak(yield* gevels(), VAK_M, ({ a }) => a);
    const nieuw: THREE.BufferGeometry[] = [];
    for (const { leden } of vakken) {
      yield;
      nieuw.push(maakVorm(leden, golf, bijGevels(leden, plekken)));
    }
    vormen = nieuw;
    if (vormen.length > 0) groep.add(...vormen.map((vorm) => new THREE.Mesh(vorm, materiaal)));
  }
  return {
    groep,
    /** Maakt het licht vast in kleine hapjes, zodat `zetLampen` daarna niets meer kost. */
    bereid,
    /** 0 is dag, 1 is nacht. */
    zetLampen(sterkte: number) {
      materiaal.uniforms.sterkte!.value = sterkte * FELHEID;
      groep.visible = sterkte > 0;
      if (!vormen && groep.visible) voltooi(bereid());
    },
    opruimen() {
      vormen?.forEach((vorm) => vorm.dispose());
      materiaal.dispose();
      groep.clear();
    },
  };
}
