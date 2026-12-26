import type { Coordinaat } from '../../src/services/ov/types.ts';
import { afstandKm } from '../../src/lib/afstand.ts';
import { metCache } from '../cache.ts';
import { haalNs } from './nsClient.ts';

type Lijn = [lng: number, lat: number][];

interface NsSpoorkaart {
  payload: { features: { geometry: { coordinates: Lijn }; properties: { from: string; to: string } }[] };
}

interface Baanvak {
  naar: string;
  punten: Coordinaat[];
  km: number;
}

/** Per station de baanvakken naar de buurstations. */
export type Spoornet = Map<string, Baanvak[]>;

function lengte(punten: Coordinaat[]): number {
  return punten.reduce((som, punt, i) => (i ? som + afstandKm(punten[i - 1]!, punt) : 0), 0);
}

export function maakSpoornet({ payload }: NsSpoorkaart): Spoornet {
  const net: Spoornet = new Map();
  const voegToe = (van: string, naar: string, punten: Coordinaat[]) =>
    net.set(van, [...(net.get(van) ?? []), { naar, punten, km: lengte(punten) }]);
  for (const { geometry, properties } of payload.features) {
    const punten = geometry.coordinates.map(([lng, lat]) => ({ lat, lng }));
    if (punten.length < 2) continue;
    voegToe(properties.from, properties.to, punten);
    voegToe(properties.to, properties.from, [...punten].reverse());
  }
  return net;
}

/** Kortste weg over het spoor tussen twee stations; null als die er niet is. */
export function zoekBaan(net: Spoornet, van: string, naar: string): Coordinaat[] | null {
  const kosten = new Map([[van, 0]]);
  const via = new Map<string, { station: string; vak: Baanvak }>();
  const open = new Set([van]);
  while (open.size > 0) {
    const station = [...open].reduce((a, b) => (kosten.get(b)! < kosten.get(a)! ? b : a));
    if (station === naar) break;
    open.delete(station);
    for (const vak of net.get(station) ?? []) {
      const nieuw = kosten.get(station)! + vak.km;
      if (nieuw >= (kosten.get(vak.naar) ?? Infinity)) continue;
      kosten.set(vak.naar, nieuw);
      via.set(vak.naar, { station, vak });
      open.add(vak.naar);
    }
  }
  if (!kosten.has(naar)) return null;
  const vakken: Coordinaat[][] = [];
  for (let stap = via.get(naar); stap; stap = via.get(stap.station)) vakken.unshift(stap.vak.punten);
  return vakken.flat();
}

export const haalSpoornet = metCache(
  async () => maakSpoornet(await haalNs<NsSpoorkaart>('/Spoorkaart-API/api/v1/spoorkaart')),
  24 * 60 * 60 * 1000,
);
