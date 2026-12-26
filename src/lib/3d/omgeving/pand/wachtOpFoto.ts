import type * as THREE from 'three';

const GEDULD_MS = 60_000;
const KIJK_MS = 60;

/** Wacht tot de foto er is. Geeft false als dat te lang duurt of niemand hem meer nodig heeft. */
export function wachtOpFoto(foto: THREE.Texture, nogNodig: () => boolean): Promise<boolean> {
  const begin = performance.now();
  return new Promise((klaar) => {
    const kijk = () => {
      const beeld = foto.image as HTMLImageElement | undefined;
      if (!nogNodig() || performance.now() - begin > GEDULD_MS) klaar(false);
      else if (beeld?.complete && beeld.width) klaar(true);
      else setTimeout(kijk, KIJK_MS);
    };
    kijk();
  });
}
