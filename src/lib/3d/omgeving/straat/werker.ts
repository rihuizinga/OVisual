import type { Punt } from '../../spoor/spoorpad';
import { leesPixels } from '../fotobeeld';
import { bereidStraatVoor, buffersVan, type Straatvraag } from './rekenStraat';
import type { Inleg } from './typen';

/** Eerst één keer de hele buurt, daarna steeds een plek om de straat omheen te leggen. */
export type Straatopdracht =
  | { soort: 'buurt'; vraag: Straatvraag; foto: { beeld: ImageBitmap; maat: number } | null }
  | { soort: 'plek'; midden: Punt; inleg: readonly Inleg[] };

let rond: ReturnType<typeof bereidStraatVoor> | null = null;

self.onmessage = ({ data }: MessageEvent<Straatopdracht>) => {
  if (data.soort === 'buurt') {
    rond = bereidStraatVoor(data.vraag, data.foto && leesPixels(data.foto.beeld, data.foto.maat));
    data.foto?.beeld.close();
  } else if (rond) {
    const uit = rond(data.midden, data.inleg);
    self.postMessage(uit, { transfer: buffersVan(uit) });
  }
};
