import * as THREE from 'three';
import { product, type Vorm } from '@/lib/winkel/producten';
import { CEL, leenProductvel } from './productvel';
import { maakProductvorm } from './vormen';

/** Langwerpige dingen worden korter bij elke hap, de rest lager. */
const LANG: readonly Vorm[] = ['broodje', 'banaan', 'doos'];

/** Losse producten op ware grootte om in iemands hand te doen, in het gewone licht van de wereld. */
export function maakHandproducten() {
  const vel = leenProductvel();
  const { kaart } = vel.vel;
  // Een klein beetje eigen licht, zodat je ook in het donker ziet wat je vasthoudt.
  const verf = new THREE.MeshStandardMaterial({
    map: kaart, color: '#a8a8a8', emissiveMap: kaart, emissive: '#ffffff', emissiveIntensity: 0.14, roughness: 0.6,
  });
  return {
    /** `deel` is hoeveel er nog over is, van 0 tot 1. Gooi bij het wisselen zelf de vorm weg met `geometry.dispose()`. */
    maak(id: string, deel = 1): THREE.Mesh {
      const { vorm, maat: [b, h, d], manier } = product(id);
      const vormpje = maakProductvorm(vorm);
      const [u, v] = vel.plek.get(id)!;
      const uv = vormpje.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * CEL + u, uv.getY(i) * CEL + v);
      const over = manier === 'eten' ? Math.max(0.2, deel) : 1;
      const lang = LANG.includes(vorm);
      vormpje.scale(b * (lang ? over : 1), h * (lang ? 1 : over), d);
      return new THREE.Mesh(vormpje, verf);
    },
    opruimen() {
      verf.dispose();
      vel.opruimen();
    },
  };
}
