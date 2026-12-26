import type * as THREE from 'three';

/** Een telefoon of tablet heeft weinig geheugen, en sluit de pagina als het op is. */
export const isZuinig = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/**
 * Laat de tekening los zodra de grafische kaart hem heeft: anders staat hij twee keer in het geheugen. Alleen voor een vel
 * dat nooit meer verandert. Raakt de grafische kaart alles kwijt, dan bouwt het scherm de wereld toch opnieuw.
 */
export function laatTekeningLos(textuur: THREE.Texture<HTMLCanvasElement>): void {
  textuur.onUpdate = () => {
    textuur.onUpdate = null;
    const { image } = textuur;
    if (image.width > 1) image.width = image.height = 1;
  };
}
