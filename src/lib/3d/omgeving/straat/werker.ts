import { leesPixels } from '../fotobeeld';
import { buffersVan, rekenStraat, type Straatvraag } from './rekenStraat';

export interface Straatopdracht {
  vraag: Straatvraag;
  /** De luchtfoto en zijn breedte in meters. */
  foto: { beeld: ImageBitmap; maat: number } | null;
}

self.onmessage = ({ data: { vraag, foto } }: MessageEvent<Straatopdracht>) => {
  const uit = rekenStraat(vraag, foto && leesPixels(foto.beeld, foto.maat));
  foto?.beeld.close();
  self.postMessage(uit, { transfer: buffersVan(uit) });
};
