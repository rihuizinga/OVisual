import { leesPixels } from '../../fotobeeld';
import { pakIn, type Ingepakt } from '../pakIn';
import type { Buurt, Tegelvorm } from '../typen';
import { verwerkVeilig } from './verwerkVeilig';

/** Berichten aan de rekenaar op de achtergrond: eerst wat er over de buurt bekend is, daarna tegels. */
export type Opdracht =
  | { soort: 'foto'; beeld: ImageBitmap; maat: number }
  | { soort: 'buurt'; buurt: Partial<Buurt> }
  | { soort: 'tegel'; nummer: number; tegel: Tegelvorm };

export interface Antwoord {
  nummer: number;
  uit: Ingepakt;
}

let buurt: Buurt = { kenmerken: {}, kaart: [], foto: null };

self.onmessage = ({ data }: MessageEvent<Opdracht>) => {
  if (data.soort === 'foto') {
    buurt = { ...buurt, foto: leesPixels(data.beeld, data.maat) };
    data.beeld.close();
  } else if (data.soort === 'buurt') buurt = { ...buurt, ...data.buurt };
  else {
    const uit = pakIn(verwerkVeilig(data.tegel, buurt));
    const antwoord: Antwoord = { nummer: data.nummer, uit };
    self.postMessage(antwoord, { transfer: Object.values(uit).map((rij: Ingepakt[keyof Ingepakt]) => rij.buffer) });
  }
};
