import type * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { maakHandproducten } from '@/lib/3d/winkel/product/inHand';
import { maakAf } from '@/lib/3d/winkel/werk';
import type { Draagsel } from '@/lib/winkel/draagsel';
import { toonRij, type Rol } from '../hulp/rij';

const SETJES: Draagsel[] = [
  { soort: 'los', producten: ['broodje-kaas'] },
  { soort: 'los', producten: ['colablik', 'reep-melk'] },
  { soort: 'los', producten: ['appel', 'water'] },
  { soort: 'mandje', producten: [] },
  { soort: 'mandje', producten: ['colablik', 'broodje-kaas', 'chips'] },
  { soort: 'mandje', producten: ['stokbrood-gezond', 'water', 'appel', 'reep-melk', 'ijskoffie', 'chips'] },
  { soort: 'tas', producten: ['chips', 'water'] },
  { soort: 'tas', producten: ['stokbrood-gezond'] },
];

/** Klanten met losse spullen, mandjes en papieren tassen. `loop=1` laat ze lopen. */
export function toon(canvas: HTMLCanvasElement) {
  const vraag = new URLSearchParams(location.search);
  const toeval = maakToeval(Number(vraag.get('stel') ?? 5) * 7919);
  const los = maakAf(maakHandproducten());
  const dingen: THREE.Object3D[] = SETJES.map((setje) => los.maakDraagsel(setje, '#0b7fc1'));
  const lopen = vraag.get('loop') === '1';
  const rol = dingen.map((): Rol => [willekeurigUiterlijk(toeval), lopen ? { gebaar: 'lopen', snelheid: 1.3 } : {}]);
  const figuren = toonRij(canvas, rol, 1.6);
  dingen.forEach((ding, i) => figuren.houd(i, ding));
  Object.assign(window, { figuren, dingen });
}
