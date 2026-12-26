import { onderdeel } from '../../../personage/onderdelen';
import { blokkenVan, pakIn, type Vormpakket } from './vormpakket';

/** Stuurt elk kledingstuk zodra het af is, en als laatste null. */
self.onmessage = ({ data }: MessageEvent<string[]>) => {
  for (const naam of data) {
    const pakket: Vormpakket = pakIn(naam, onderdeel(naam));
    self.postMessage(pakket, { transfer: blokkenVan(pakket) });
  }
  self.postMessage(null);
};
