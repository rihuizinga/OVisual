import type { Punt } from '../../spoor/spoorpad';
import { leesPixels } from '../fotobeeld';
import { bereidStraatVoor, buffersVan, type Straatvraag } from './rekenStraat';
import type { Inleg } from './typen';

/** Eerst één keer de hele buurt, daarna steeds een plek om de straat omheen te leggen. */
export type Straatopdracht =
  | { soort: 'buurt'; vraag: Straatvraag; foto: { beeld: ImageBitmap; maat: number } | null }
  /** De luchtfoto kwam pas na de straat. */
  | { soort: 'foto'; foto: { beeld: ImageBitmap; maat: number } }
  | { soort: 'plek'; midden: Punt; inleg?: readonly Inleg[] };

let inleg: readonly Inleg[] = [];
let straat: ReturnType<typeof bereidStraatVoor> | null = null;

self.onmessage = ({ data }: MessageEvent<Straatopdracht>) => {
  if (data.soort === 'buurt') {
    straat = bereidStraatVoor(data.vraag, data.foto && leesPixels(data.foto.beeld, data.foto.maat));
    data.foto?.beeld.close();
    self.postMessage('voorbereid');
  } else if (data.soort === 'foto') {
    straat?.verf(leesPixels(data.foto.beeld, data.foto.maat));
    data.foto.beeld.close();
  } else if (straat) {
    if (data.inleg) inleg = data.inleg;
    const uit = straat.rond(data.midden, inleg);
    self.postMessage(uit, { transfer: buffersVan(uit) });
  }
};
