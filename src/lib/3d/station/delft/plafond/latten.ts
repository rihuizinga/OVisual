import * as THREE from 'three';
import type { Werk } from '../../../navigatie/werk';
import type { Punt } from '../../../spoor/spoorpad';
import { metBinnenlicht, type Lichtstand } from '../../basis/binnenlicht';
import { Oppervlak } from '../../basis/oppervlak';
import { doorsnede, reeks } from '../../basis/stelsel';
import { tekenvel } from '../../basis/tekenvel';
import { legNoordlatten } from '../noordhal/plafond';
import { HAL } from '../plan';
import { KAART_PX, KAARTBEELD, tekenKaart } from './kaart';
import { binnenDakraam, gewelfhoogte, latstukken } from './vorm';

/** Latten van 7 bij 10 centimeter, 24 centimeter uit elkaar; ertussen zie je het donkere dak. */
const [LAT_HOOG, HALF_DIK] = [0.1, 0.035];
export const TUSSEN = 0.24;
/** De kaart ligt één keer over de hele hal: links, noord, breed en lang. */
export const KAART = { v: -27, u: -46, b: 50.4, l: 64.2 };
/** Vakken van het plafond van ver, en hoe donker de latten samen ogen. */
const VER_VAK_M = 1.6;
const VER_TINT = [0.78, 0.78, 0.78, 0.78] as const;
/** De onderkant krijgt een plek buiten de kaart en blijft dus effen. */
const EFFEN: Punt = [-1, -1];

/** Plek op de kaart. Wie van de trappen omhoog kijkt, leest de letters goed; daarom ligt de bovenrand aan de zuidkant. */
const opKaart = (v: number, u: number): Punt => [(v - KAART.v) / KAART.b, 1 - (u - KAART.u) / KAART.l];

/**
 * Staande latten die samen het gewelf vormen. De kaart staat alleen op de twee zijkanten: dwars op de latten zie je hem, in de lengte
 * niet. Over de hoogte van een lat loopt de kaart door tot de volgende, zodat het beeld van opzij heel blijft.
 */
export function* maakLatten(): Werk<THREE.BufferGeometry> {
  const vlak = new Oppervlak();
  for (let u = KAART.u + TUSSEN; u < 17.6; u += TUSSEN) {
    const rand = doorsnede(HAL, u);
    if (!rand) continue;
    for (const [van, tot] of latstukken(u, rand[0] + 0.15, rand[1] - 0.15)) {
      const vs = reeks(van, tot, 2.4);
      for (let i = 1; i < vs.length; i++) {
        const [a, b] = [vs[i - 1]!, vs[i]!];
        const [ya, yb] = [gewelfhoogte(a, u), gewelfhoogte(b, u)];
        for (const kant of [-1, 1]) {
          const z = u + kant * HALF_DIK;
          const verder = u + kant * TUSSEN;
          vlak.vierhoek(
            [[a, ya, z], [b, yb, z], [b, yb + LAT_HOOG, z], [a, ya + LAT_HOOG, z]],
            [opKaart(a, u), opKaart(b, u), opKaart(b, verder), opKaart(a, verder)],
            [1, 1, 0.38, 0.38],
          );
        }
        vlak.vierhoek(
          [[a, ya, u - HALF_DIK], [b, yb, u - HALF_DIK], [b, yb, u + HALF_DIK], [a, ya, u + HALF_DIK]],
          [EFFEN, EFFEN, EFFEN, EFFEN],
        );
      }
    }
    yield;
  }
  legNoordlatten(vlak, EFFEN);
  return vlak.bouw();
}

/** Hetzelfde plafond als één gladde vorm: van buiten door het glas zie je geen losse latten. */
export function maakVerPlafond(): THREE.BufferGeometry {
  const vlak = new Oppervlak();
  for (let u = KAART.u + 0.2; u < 17.4; u += VER_VAK_M) {
    const eind = Math.min(17.5, u + VER_VAK_M);
    const [a, b] = [doorsnede(HAL, u), doorsnede(HAL, eind)];
    if (!a || !b) continue;
    const vs = reeks(Math.max(a[0], b[0]) + 0.15, Math.min(a[1], b[1]) - 0.15, VER_VAK_M);
    for (let i = 1; i < vs.length; i++) {
      const hoeken: [Punt, Punt, Punt, Punt] = [[vs[i - 1]!, u], [vs[i]!, u], [vs[i]!, eind], [vs[i - 1]!, eind]];
      if (hoeken.every(([v, w]) => binnenDakraam(v, w) > 0)) continue;
      // Net boven het gladde gewelf, zodat de witte rand ervoor blijft.
      const [p, q, r, s] = hoeken.map(([v, w]) => [v, gewelfhoogte(v, w) + 0.06, w] as const);
      const [pk, qk, rk, sk] = hoeken.map(([v, w]) => opKaart(v, w));
      vlak.vierhoek([p!, q!, r!, s!], [pk!, qk!, rk!, sk!], VER_TINT);
    }
  }
  return vlak.bouw();
}

/** Leest de getekende kaart als inkt, van 0 tot 255, en geeft het grote tekenvel meteen weer weg. */
function leesInkt(canvas: HTMLCanvasElement, inkt: Uint8Array) {
  const stift = canvas.getContext('2d');
  const [breed, hoog] = KAART_PX;
  const RIJEN = 256;
  for (let y = 0; stift && y < hoog; y += RIJEN) {
    const { data } = stift.getImageData(0, y, breed, Math.min(RIJEN, hoog - y));
    for (let i = 0; i < data.length; i += 4) inkt[y * breed + i / 4] = 255 - data[i]!;
  }
  [canvas.width, canvas.height] = [0, 0];
}

/** De kaart met één getal per beeldpunt: een kwart van het geheugen van een gewone afbeelding. */
export function maakInkt(): THREE.DataTexture {
  const inkt = new Uint8Array(KAART_PX[0] * KAART_PX[1]);
  leesInkt(tekenvel(...KAART_PX, (stift) => tekenKaart(stift)), inkt);
  const kaart = new THREE.DataTexture(inkt, ...KAART_PX, THREE.RedFormat);
  [kaart.minFilter, kaart.magFilter] = [THREE.LinearMipmapLinearFilter, THREE.LinearFilter];
  kaart.generateMipmaps = true;
  kaart.unpackAlignment = 1;
  kaart.anisotropy = 8;
  kaart.needsUpdate = true;
  if (KAARTBEELD) {
    new THREE.ImageLoader().load(KAARTBEELD.adres, (beeld) => {
      leesInkt(tekenvel(...KAART_PX, (stift) => tekenKaart(stift, beeld)), inkt);
      kaart.needsUpdate = true;
    });
  }
  return kaart;
}

/** Donkerblauw, bijna zwart, zoals op de foto van de eigenaar. In lineaire kleur, zodat het onder de warme lampen blauw blijft. */
const INKT = 'vec3(0.018, 0.028, 0.095)';

/** De ingelezen kaart per station, zodat een andere ruimte hem niet nog eens hoeft te tekenen. */
const kaarten = new WeakMap<Lichtstand, THREE.DataTexture>();
export const kaartVan = (licht: Lichtstand) => kaarten.get(licht);

/** Witte latten met de kaart in stippen, zoals het echte plafond. Van ver lopen de stippen over in blauwgrijs. */
export function maakLatstof(licht: Lichtstand): THREE.MeshStandardMaterial {
  const stof = metBinnenlicht(new THREE.MeshStandardMaterial({
    color: '#eef0f1', roughness: 0.6, side: THREE.DoubleSide, vertexColors: true,
  }), licht);
  const kaart = maakInkt();
  kaarten.set(licht, kaart);
  stof.addEventListener('dispose', () => kaart.dispose());
  const [verlicht, sleutel] = [stof.onBeforeCompile, stof.customProgramCacheKey()];
  stof.onBeforeCompile = (programma, tekenaar) => {
    verlicht.call(stof, programma, tekenaar);
    programma.uniforms.kaartinkt = { value: kaart };
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vKaart;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvKaart = uv;');
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vKaart;\nuniform sampler2D kaartinkt;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float inkt = texture2D(kaartinkt, vKaart).r * step(0.0, vKaart.x);
        vec2 stip = vKaart * vec2(${KAART.b.toFixed(1)}, ${KAART.l.toFixed(1)}) / vec2(0.022, 0.022);
        float grof = clamp(max(fwidth(stip.x), fwidth(stip.y)) * 1.6 - 0.3, 0.0, 1.0);
        float straal = sqrt(inkt) * 0.6;
        float punt = 1.0 - smoothstep(straal - 0.12, straal + 0.12, length(fract(stip) - 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${INKT}, 0.94 * mix(punt * step(0.04, inkt), min(inkt * 1.15, 1.0), grof));`);
  };
  stof.customProgramCacheKey = () => `${sleutel}-latten`;
  return stof;
}
