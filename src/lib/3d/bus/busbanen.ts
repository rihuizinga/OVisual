import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../spoor/spoorpad';
import { BUSSTATIONS } from './halte/delft';
import { busbanen } from './halte/indeling';
import { maakBusstelsel } from './stelsel';

/** Waar bij dit station bussen staan; daar ligt geen straat om op te lopen. */
export function busbanenBij(code: string, station: Coordinaat): Punt[][] {
  const kaart = BUSSTATIONS[code];
  return kaart ? busbanen(kaart, maakBusstelsel(kaart.midden, kaart.vooruit, station)) : [];
}
