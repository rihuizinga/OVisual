import type * as THREE from 'three';

/** Het deel van het scherm waar je de knoppen ziet. Het beeld zelf loopt soms door onder de balk van de browser. */
const kaderVan = (canvas: HTMLCanvasElement): HTMLElement | null => canvas.closest<HTMLElement>('[data-kader]');

/** Zo hoog is het beeld tot aan de balk van de browser. */
export function zichtbaarHoog(canvas: HTMLCanvasElement): number {
  const hoog = canvas.getBoundingClientRect().height;
  return Math.min(hoog, kaderVan(canvas)?.clientHeight || hoog);
}

/**
 * Houdt jou en de horizon op dezelfde plek in het deel dat je ziet. Wat er onder de balk nog bij komt, is een strook extra:
 * het beeld schuift daar niet voor op.
 */
export function houdMidden(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera, vraagBeeld: () => void) {
  function meet() {
    const { clientWidth: breed, clientHeight: hoog } = canvas;
    if (!breed || !hoog) return;
    camera.setViewOffset(breed, zichtbaarHoog(canvas), 0, 0, breed, hoog);
    vraagBeeld();
  }
  const maat = new ResizeObserver(meet);
  maat.observe(canvas);
  const kader = kaderVan(canvas);
  if (kader) maat.observe(kader);
  return { opruimen: () => maat.disconnect() };
}
