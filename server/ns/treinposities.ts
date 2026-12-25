import type { VoertuigPositie } from '../../src/services/ov/types.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';

interface NsVoertuig {
  treinNummer: number;
  lat: number;
  lng: number;
  snelheid?: number;
  richting?: number;
}

export const haalTreinposities = metCache(async (): Promise<VoertuigPositie[]> => {
  const { payload } = await haalNs<{ payload: { treinen: NsVoertuig[] } }>('/virtual-train-api/api/vehicle');
  // NS meldt geen meettijd per trein; daarom het moment van ophalen.
  const bijgewerkt = new Date().toISOString();
  return payload.treinen.map((trein) => ({
    id: `trein-${trein.treinNummer}`,
    soort: 'trein',
    nummer: String(trein.treinNummer),
    vervoerder: null,
    lat: trein.lat,
    lng: trein.lng,
    snelheid: trein.snelheid ?? null,
    koers: trein.richting ?? null,
    bijHalte: null,
    bijgewerkt,
  }));
}, 10_000);
