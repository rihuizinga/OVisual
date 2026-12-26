import * as THREE from 'three';
import type { Draagsel } from '@/lib/winkel/draagsel';
import { product, type Vorm } from '@/lib/winkel/producten';
import type { Afvalsoort } from '../../wereld/afval/afval';
import { maakAfvalvorm } from './afvalvormen';
import { kleedProduct, maakDraagvorm } from './draagvorm';
import { leenProductvel } from './productvel';
import type { Werk } from '../werk';

/** Langwerpige dingen worden korter bij elke hap, de rest lager. */
const LANG: readonly Vorm[] = ['broodje', 'croissant', 'banaan', 'doos'];

/** Losse producten op ware grootte om in iemands hand te doen, in het gewone licht van de wereld. */
export function* maakHandproducten() {
  const vel = yield* leenProductvel();
  const { kaart } = vel.vel;
  // Een klein beetje eigen licht, zodat je ook in het donker ziet wat je vasthoudt.
  const verf = new THREE.MeshStandardMaterial({
    map: kaart, color: '#a8a8a8', emissiveMap: kaart, emissive: '#ffffff', emissiveIntensity: 0.14, roughness: 0.6, vertexColors: true,
  });
  // Ook dat eigen licht krijgt de kleur van het ding, anders wordt een mandje bleek.
  verf.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
  };
  const afvalverf = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8, side: THREE.DoubleSide });
  return {
    /** Het lege bekertje, zakje of blikje dat je vasthoudt tot je een prullenbak vindt. */
    maakAfval: (soort: Afvalsoort): THREE.Mesh => new THREE.Mesh(maakAfvalvorm(soort), afvalverf),
    /** Losse producten, een mandje of een tas met wat erin zit. `tint` is de kleur van het mandje. */
    maakDraagsel: (draagsel: Draagsel, tint: string): THREE.Mesh => new THREE.Mesh(maakDraagvorm(draagsel, vel, tint), verf),
    /** `deel` is hoeveel er nog over is, van 0 tot 1. Gooi bij het wisselen zelf de vorm weg met `geometry.dispose()`. */
    maak(id: string, deel = 1): THREE.Mesh {
      const { vorm, manier } = product(id);
      const over = manier === 'eten' ? Math.max(0.2, deel) : 1;
      const lang = LANG.includes(vorm);
      return new THREE.Mesh(kleedProduct(id, vel).scale(lang ? over : 1, lang ? 1 : over, 1), verf);
    },
    opruimen() {
      verf.dispose();
      afvalverf.dispose();
      vel.opruimen();
    },
  };
}

export type Handproducten = ReturnType<typeof maakHandproducten> extends Werk<infer T> ? T : never;
