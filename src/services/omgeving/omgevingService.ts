import type { Coordinaat } from '../ov/types';
import { haalJson } from '../ov/api/haalJson';
import type { Buitenspullen } from '../../lib/3d/omgeving/spullen/typen';
import type { Kaartpand } from './types';
import { centrumBij, samen } from './centrum';
import { straatbeeldBij } from './straatbeeld';
import { vasteKaart } from './vasteKaart';

/** Hoe de buurt eruitziet: kleuren van gebouwen en wat er op straat ligt. */
export const omgevingService = {
  pandkleuren: ({ lat, lng }: Coordinaat, signal?: AbortSignal) =>
    haalJson<Kaartpand[]>('pandkleuren', { lat: lat.toFixed(4), lng: lng.toFixed(4) }, signal),
  /** Bomen, lantaarns en bankjes. Zonder antwoord is de straat gewoon leeg: hier hoort nooit een foutmelding bij. */
  async buitenspullen(station: string, signal?: AbortSignal): Promise<Buitenspullen> {
    const [vast, centrum] = await Promise.all([vasteKaart(station), centrumBij(station)]);
    if (vast) return centrum ? samen(vast.spullen, centrum.spullen) : vast.spullen;
    return haalJson<Buitenspullen>('buitenspullen', { station }, signal).catch((): Buitenspullen => ({}));
  },
  /** Verkeersborden op hun echte plek, voor stations waar we die van hebben. */
  straatbeeld: straatbeeldBij,
};
