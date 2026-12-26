import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import type { Vorm } from './vormen';

/** Hoogstens zoveel punten per hapje. */
const HAP_PUNTEN = 12_000;

/** Hetzelfde als `voegSamen`, maar in hapjes: voor de duizenden losse blokjes van een heel station. */
export function* voegInHapjes(delen: readonly Vorm[]): Werk<Vorm> {
  const namen = Object.keys(delen[0]!.attributes);
  const punten = delen.reduce((som, deel) => som + deel.getAttribute('position').count, 0);
  const lengte = delen.reduce((som, deel) => som + deel.index!.count, 0);
  const index = punten > 65_535 ? new Uint32Array(lengte) : new Uint16Array(lengte);
  const vakken = namen.map((naam) => {
    const { itemSize, normalized } = delen[0]!.getAttribute(naam);
    return { naam, itemSize, normalized, reeks: new Float32Array(punten * itemSize) };
  });
  let [punt, plek, hap] = [0, 0, 0];
  for (const deel of delen) {
    if (Object.keys(deel.attributes).length !== namen.length) throw new Error('Vormen passen niet bij elkaar');
    for (const { naam, itemSize, reeks } of vakken) reeks.set(deel.getAttribute(naam).array, punt * itemSize);
    const hier = deel.index!.array;
    for (let i = 0; i < hier.length; i++) index[plek + i] = hier[i]! + punt;
    const aantal = deel.getAttribute('position').count;
    [punt, plek, hap] = [punt + aantal, plek + hier.length, hap + aantal];
    deel.dispose();
    if (hap > HAP_PUNTEN) {
      hap = 0;
      yield;
    }
  }
  const heel = new THREE.BufferGeometry();
  for (const { naam, itemSize, normalized, reeks } of vakken) {
    heel.setAttribute(naam, new THREE.BufferAttribute(reeks, itemSize, normalized));
  }
  heel.setIndex(new THREE.BufferAttribute(index, 1));
  return heel;
}
