/** Luchtfoto als losse pixels, met noord boven. */
export interface Fotobeeld {
  pixels: Uint8ClampedArray;
  zijde: number;
  /** Breedte in meters, met het midden op nul. */
  maat: number;
}

/** Leest de foto op de achtergrond. Lukt dat niet, dan blijven geschatte kleuren staan. */
export function leesPixels(beeld: ImageBitmap, maat: number): Fotobeeld | null {
  try {
    const doek = new OffscreenCanvas(beeld.width, beeld.height).getContext('2d', { willReadFrequently: true });
    if (!doek) return null;
    doek.drawImage(beeld, 0, 0);
    return { pixels: doek.getImageData(0, 0, beeld.width, beeld.height).data, zijde: beeld.width, maat };
  } catch {
    return null;
  }
}

/** Kleur op een plek in meters: x naar oost, z naar zuid. Buiten de foto is er niets. */
export function fotoproef({ pixels, zijde, maat }: Fotobeeld, x: number, z: number): [number, number, number] | null {
  const [kolom, rij] = [Math.floor((x / maat + 0.5) * zijde), Math.floor((z / maat + 0.5) * zijde)];
  if (kolom < 0 || rij < 0 || kolom >= zijde || rij >= zijde) return null;
  const i = (rij * zijde + kolom) * 4;
  return [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
}
