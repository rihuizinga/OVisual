import * as THREE from 'three';
import type { Plek3, Verf } from './typen';

/** Stapjes per meter voor de plek op een vlak; de shader deelt hier weer door. */
export const PER_M = 64;

const OMHOOG = new THREE.Vector3(0, 1, 0);
const OOST = new THREE.Vector3(1, 0, 0);

/** Rechts en omhoog langs een vlak, zodat stenen altijd waterpas liggen. */
function assen(normaal: THREE.Vector3) {
  const rechts = Math.abs(normaal.y) > 0.999 ? OOST.clone() : new THREE.Vector3().crossVectors(OMHOOG, normaal).normalize();
  return { rechts, op: new THREE.Vector3().crossVectors(normaal, rechts) };
}

type Rijen = Record<'plek' | 'normaal' | 'verf' | 'vlak' | 'index', number[]>;

/** Zet de rijen om in zo weinig mogelijk geheugen: 24 bytes per hoekpunt. */
function maakVorm({ plek, normaal, verf, vlak, index }: Rijen): THREE.BufferGeometry {
  const vorm = new THREE.BufferGeometry();
  const klein = plek.length / 3 < 65_536;
  vorm.setAttribute('position', new THREE.BufferAttribute(new Float32Array(plek), 3));
  vorm.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(normaal, Math.round), 4, true));
  vorm.setAttribute('verf', new THREE.BufferAttribute(Uint8Array.from(verf), 4, true));
  vorm.setAttribute('vlak', new THREE.BufferAttribute(Int16Array.from(vlak, Math.round), 2));
  vorm.setIndex(new THREE.BufferAttribute(klein ? Uint16Array.from(index) : Uint32Array.from(index), 1));
  vorm.computeBoundingSphere();
  return vorm;
}

/** Verzamelt vlakken tot één vorm. Alles in meters: x naar rechts, y omhoog en z naar je toe, gezien van het plein. */
export function maakMetselaar() {
  const rijen: Rijen = { plek: [], normaal: [], verf: [], vlak: [], index: [] };
  const { plek, index } = rijen;
  let stand = new THREE.Matrix4();

  function hoek(punt: THREE.Vector3, normaal: THREE.Vector3, { kleur, stof }: Verf, u: number, v: number) {
    plek.push(punt.x, punt.y, punt.z);
    rijen.normaal.push(normaal.x * 127, normaal.y * 127, normaal.z * 127, 0);
    rijen.verf.push(...kleur, stof);
    rijen.vlak.push(u * PER_M, v * PER_M);
    return plek.length / 3 - 1;
  }

  return {
    /** Alles wat `bouw` maakt, staat op de plek en in de draai van deze matrix. */
    in(matrix: THREE.Matrix4, bouw: () => void) {
      const vorige = stand;
      stand = vorige.clone().multiply(matrix);
      bouw();
      stand = vorige;
    },
    /** Plat vlak met de hoeken tegen de klok in, gezien van buiten. `driehoeken` is nodig als het niet bol is. */
    vlak(hoeken: readonly Plek3[], verf: Verf, driehoeken?: readonly (readonly number[])[], nul: Plek3 = [0, 0, 0]) {
      const punten = hoeken.map((punt) => new THREE.Vector3(...punt));
      const stukken = driehoeken ?? punten.slice(2).map((_, i) => [0, i + 1, i + 2]);
      // Som over alle driehoeken: klopt ook als de eerste drie hoeken op één lijn liggen.
      const normaal = new THREE.Vector3();
      for (const [a, b, c] of stukken) {
        const [ab, ac] = [b!, c!].map((i) => punten[i]!.clone().sub(punten[a!]!));
        normaal.add(ab!.cross(ac!));
      }
      normaal.normalize();
      const { rechts, op } = assen(normaal);
      const buiten = normaal.clone().transformDirection(stand);
      const begin = new THREE.Vector3(...nul);
      const nummers = punten.map((punt) => {
        const los = punt.clone().sub(begin);
        return hoek(punt.clone().applyMatrix4(stand), buiten, verf, los.dot(rechts), los.dot(op));
      });
      for (const stuk of stukken) index.push(...stuk.map((i) => nummers[i]!));
    },
    /** Rond ding om een staande as, met zacht verlopend licht. `profiel` loopt van onder naar boven als [straal, hoogte]. */
    rond(profiel: readonly (readonly [number, number])[], zijden: number, verf: Verf) {
      const ringen = profiel.map(([straal, y], i) => {
        const [vorige, volgende] = [profiel[Math.max(0, i - 1)]!, profiel[Math.min(profiel.length - 1, i + 1)]!];
        const helling = new THREE.Vector2(volgende[1] - vorige[1], vorige[0] - volgende[0]).normalize();
        return Array.from({ length: zijden + 1 }, (_, k) => {
          const h = (k / zijden) * 2 * Math.PI;
          const [s, c] = [Math.sin(h), Math.cos(h)];
          const buiten = new THREE.Vector3(s * helling.x, helling.y, c * helling.x).transformDirection(stand);
          return hoek(new THREE.Vector3(s * straal, y, c * straal).applyMatrix4(stand), buiten, verf, h * straal, y);
        });
      });
      for (let i = 1; i < ringen.length; i++) {
        for (let k = 0; k < zijden; k++) {
          const [a, b, c, d] = [ringen[i - 1]![k]!, ringen[i - 1]![k + 1]!, ringen[i]![k + 1]!, ringen[i]![k]!];
          index.push(a, b, c, a, c, d);
        }
      }
    },
    driehoeken: () => index.length / 3,
    klaar: () => maakVorm(rijen),
  };
}
export type Metselaar = ReturnType<typeof maakMetselaar>;
