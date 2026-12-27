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

/**
 * Geeft alle tegels van deze gebouwen meteen terug. Alle gebouwen in de app delen één voorraad, en wat niemand meer bijwerkt,
 * telt daar voor altijd als in gebruik.
 */
export function vergeetTegels(tegels: Pick<TilesRenderer, 'traverse' | 'lruCache'>) {
  // Eerst verzamelen: een weggehaald stuk vergeet zijn kinderen.
  const alle: object[] = [];
  tegels.traverse((tegel) => {
    alle.push(tegel);
    return false;
  }, null);
  for (const tegel of alle) tegels.lruCache.remove(tegel);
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

/** Het beeld is uitgelezen; het bestand waar het uit kwam, heeft niemand meer nodig. */
export function vergeetBestand(tegel: unknown) {
  const uitgelezen = (tegel as { engineData?: { metadata?: unknown } } | undefined)?.engineData;
  if (uitgelezen) uitgelezen.metadata = null;
}
