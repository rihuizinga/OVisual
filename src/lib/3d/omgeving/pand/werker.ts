import type { Buurt, Fotobeeld, Tegeluitkomst, Tegelvorm } from './typen';
import { verwerkVeilig } from './verwerkVeilig';

/** Berichten aan de rekenaar op de achtergrond: eerst wat er over de buurt bekend is, daarna tegels. */
export type Opdracht =
  | { soort: 'foto'; beeld: ImageBitmap; maat: number }
  | { soort: 'buurt'; buurt: Partial<Buurt> }
  | { soort: 'tegel'; nummer: number; tegel: Tegelvorm };

export interface Antwoord {
  nummer: number;
  uit: Tegeluitkomst;
}

let buurt: Buurt = { kenmerken: {}, kaart: [], foto: null };

/** Lukt lezen niet, dan blijven de geschatte dakkleuren staan. */
function leesPixels(beeld: ImageBitmap, maat: number): Fotobeeld | null {
  try {
    const doek = new OffscreenCanvas(beeld.width, beeld.height).getContext('2d', { willReadFrequently: true });
    if (!doek) return null;
    doek.drawImage(beeld, 0, 0);
    return { pixels: doek.getImageData(0, 0, beeld.width, beeld.height).data, zijde: beeld.width, maat };
  } catch {
    return null;
  }
}

self.onmessage = ({ data }: MessageEvent<Opdracht>) => {
  if (data.soort === 'foto') {
    buurt = { ...buurt, foto: leesPixels(data.beeld, data.maat) };
    data.beeld.close();
  } else if (data.soort === 'buurt') buurt = { ...buurt, ...data.buurt };
  else {
    const uit = verwerkVeilig(data.tegel, buurt);
    const antwoord: Antwoord = { nummer: data.nummer, uit };
    self.postMessage(antwoord, { transfer: Object.values(uit).map((rij: Tegeluitkomst['verf'] | Float32Array) => rij.buffer) });
  }
};
