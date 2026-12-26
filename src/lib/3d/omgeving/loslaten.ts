import type { TilesRenderer } from '3d-tiles-renderer';
import * as THREE from 'three';

/** Maakt de rij leeg zodra de grafische kaart hem heeft. three.js bewaart verder alleen de aantallen, en die blijven staan. */
function leegNaUpload(this: { array: THREE.TypedArray }) {
  this.array = this.array.slice(0, 0);
}

/**
 * Laat onze eigen kopie van een vorm los na het uploaden: anders staat elk gebouw dubbel in het geheugen van de telefoon.
 * Daarna kan niemand de hoekpunten nog lezen; grenzen moeten dus al bekend zijn.
 */
export function laatLos(vorm: THREE.BufferGeometry) {
  for (const rij of [...Object.values(vorm.attributes), vorm.index]) {
    if (rij instanceof THREE.InterleavedBufferAttribute) rij.data.onUpload(leegNaUpload);
    else rij?.onUpload(leegNaUpload);
  }
}

/** Viel de grafische kaart weg, dan zijn losgelaten vormen kwijt. Vergeet ze, dan komen ze vanzelf opnieuw binnen. */
export function haalOpnieuwNaUitval(canvas: HTMLCanvasElement, { lruCache }: TilesRenderer, vraagBeeld: () => void): () => void {
  const opnieuw = () => {
    // De bibliotheek geeft zelf geen lijst van wat er geladen is.
    const { itemSet } = lruCache as unknown as { itemSet: Map<object, unknown> };
    for (const tegel of [...itemSet.keys()]) lruCache.remove(tegel);
    vraagBeeld();
  };
  canvas.addEventListener('webglcontextrestored', opnieuw);
  return () => canvas.removeEventListener('webglcontextrestored', opnieuw);
}
