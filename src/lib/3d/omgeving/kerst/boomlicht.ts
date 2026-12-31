import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../spoor/wereld';
import { maakToeval } from '../../fiets/toeval';
import { bouwBoom, type Tak } from '../spullen/boom';
import type { Lampje } from './lichtpunten';

/** Langs deze straten hangen de bomen vol. Naar foto's van de Brabantse Turfmarkt en het Bastiaansplein; de rest is erbij bedacht. */
const STRATEN: readonly (readonly (readonly [number, number])[])[] = [
  [[52.00841, 4.36199], [52.00893, 4.36165], [52.00999, 4.36093], [52.01069, 4.36022]],
  [[52.01069, 4.36022], [52.01151, 4.36183], [52.01225, 4.36147]],
  [[52.01089, 4.36265], [52.01114, 4.36331], [52.01147, 4.36202]],
  [[52.01195, 4.36075], [52.01252, 4.36216]],
  [[52.00903, 4.36393], [52.00926, 4.36435]],
];
const BREED_M = 24;
/** Lager dan dit blijft de stam kaal. */
const STAM_KAAL_M = 2.1;
const TUSSEN_M = 0.085;

/** Staat een boom in een straat met lichtjes? Voor plekken in meters rond `midden`. */
export function maakBoomkeuze(midden: Coordinaat): (boom: { x: number; z: number }) => boolean {
  const naar = maakProjectie(midden);
  const stukken = STRATEN.flatMap((straat) => straat.slice(1).map((tot, i) => [naar(straat[i]!), naar(tot)] as const));
  return ({ x, z }) => stukken.some(([[ax, az], [bx, bz]]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const deel = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(x - ax - dx * deel, z - az - dz * deel) < BREED_M;
  });
}

/** Lampjes om de takken van dezelfde boom als in `spullen/boom.ts`, en dunner langs de twijgen erachter. */
export function boomlampjes(zaad: number): Lampje[] {
  const takken: Tak[] = [];
  bouwBoom(zaad, takken).dispose();
  const toeval = maakToeval(zaad + 40);
  const uit: Lampje[] = [];
  const om = (van: THREE.Vector3, tot: THREE.Vector3, tussen: number, ruim: number) => {
    const aantal = Math.round(van.distanceTo(tot) / tussen);
    for (let i = 0; i < aantal; i++) {
      const plek = van.clone().lerp(tot, (i + toeval()) / aantal);
      const draai = toeval() * Math.PI * 2;
      const y = plek.y + (toeval() - 0.5) * ruim;
      if (plek.y > STAM_KAAL_M) uit.push([plek.x + Math.cos(draai) * ruim, y, plek.z + Math.sin(draai) * ruim, 2]);
    }
  };
  for (const { van, tot, dik } of takken) {
    om(van, tot, TUSSEN_M * (dik > 0.1 ? 0.45 : 1), dik + 0.03);
    if (dik > 0.1) continue;
    const richting = tot.clone().sub(van).normalize();
    for (const bij of [0.45, 0.75, 1]) {
      const naar = richting.clone().add(new THREE.Vector3((toeval() - 0.5) * 1.3, 0.3, (toeval() - 0.5) * 1.3)).normalize();
      const begin = van.clone().lerp(tot, bij);
      om(begin, begin.clone().addScaledVector(naar, 1.1 + toeval() * 0.9), TUSSEN_M * 1.4, 0.04);
    }
  }
  return uit;
}

/** Snoeren om een kerstboom: rondjes naar boven die een beetje doorhangen, met de maten van `markt/terras/kerstboom.ts`. */
export function kerstboomlampjes(hoog: number, aantal = 620): Lampje[] {
  const toeval = maakToeval(77);
  return Array.from({ length: aantal }, (_, i): Lampje => {
    // Onderin is de boom breder, dus daar horen meer lampjes.
    const deel = 1 - Math.sqrt(1 - (i + 0.5) / aantal);
    const straal = 0.3 + 2.6 * (1 - deel) + (toeval() - 0.5) * 0.25;
    const draai = deel * Math.PI * 2 * 13 + toeval() * 0.12;
    return [Math.cos(draai) * straal, 1.3 + deel * (hoog - 1.5) + Math.sin(draai * 5) * 0.14, Math.sin(draai) * straal, 2];
  });
}
