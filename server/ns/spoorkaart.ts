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

/** Knipt een baan af op een afstand in kilometers, met een eigen punt op de knip. */
function eersteStuk(punten: Coordinaat[], km: number): Coordinaat[] {
  const uit = [punten[0]!];
  let rest = km;
  for (let i = 1; i < punten.length && rest > 0; i++) {
    const [a, b] = [punten[i - 1]!, punten[i]!];
    const stuk = afstandKm(a, b);
    const deel = stuk > rest ? rest / stuk : 1;
    uit.push({ lat: a.lat + (b.lat - a.lat) * deel, lng: a.lng + (b.lng - a.lng) * deel });
    rest -= stuk;
  }
  return uit;
}

/** Zo ver kijken we om de richting te bepalen; vlak bij een station liggen de lijnen grillig. */
const RICHTING_KM = 0.3;
/** Meer knik dan zo'n 45 graden rijdt een trein niet; dan is dit een kopstation of een andere lijn. */
const MIN_RECHTDOOR = 0.7;

function richting(baan: Coordinaat[]): [number, number] {
  const [begin, eind] = [baan[0]!, eersteStuk(baan, RICHTING_KM).at(-1)!];
  const [dx, dy] = [(eind.lng - begin.lng) * Math.cos((begin.lat * Math.PI) / 180), eind.lat - begin.lat];
  const lang = Math.hypot(dx, dy) || 1;
  return [dx / lang, dy / lang];
}

/** Het echte spoor waarover een trein bij dit station aankomt om daarna `baan` te rijden; leeg als er geen spoor rechtdoor ligt. */
export function zoekAanloop(net: Spoornet, station: string, baan: Coordinaat[], km: number): Coordinaat[] {
  const [x, y] = richting(baan);
  const keuzes = (net.get(station) ?? []).map(({ punten }) => {
    const [dx, dy] = richting(punten);
    return { punten, rechtdoor: -(dx * x + dy * y) };
  });
  const beste = keuzes.sort((a, b) => b.rechtdoor - a.rechtdoor)[0];
  if (!beste || beste.rechtdoor < MIN_RECHTDOOR) return [];
  return eersteStuk(beste.punten, km).slice(1).reverse();
}

export const haalSpoornet = metCache(
  async () => maakSpoornet(await haalNs<NsSpoorkaart>('/Spoorkaart-API/api/v1/spoorkaart')),
  24 * 60 * 60 * 1000,
);
