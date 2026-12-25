import type { Treinpositie } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';

interface NsVoertuig {
  treinNummer: number;
  lat: number;
  lng: number;
  snelheid?: number;
}

export const haalTreinposities = metCache(async (): Promise<Treinpositie[]> => {
  const { payload } = await haalNs<{ payload: { treinen: NsVoertuig[] } }>('/virtual-train-api/api/vehicle');
  // NS meldt geen meettijd per trein; daarom het moment van ophalen.
  const bijgewerkt = new Date().toISOString();
  return payload.treinen.map((trein) => ({
    ritnummer: String(trein.treinNummer),
    lat: trein.lat,
    lng: trein.lng,
    snelheid: trein.snelheid ?? null,
    bijgewerkt,
  }));
}, 10_000);
