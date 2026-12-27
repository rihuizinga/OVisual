import type { Grond } from '@/lib/wegen/grond';
import { centrumBij } from '../omgeving/centrum';
import { vasteKaart, verreGrond } from '../omgeving/vasteKaart';
import { serverAdres } from './api/adres';
import { haalJson } from './api/haalJson';
import { haalWeer } from './api/haalWeer';
import type {
  Halte,
  Haltevertrek,
  Looproute,
  Plattegrond,
  Reis,
  Ritlijn,
  Treinpositie,
  Treinstatus,
  TreinOpPerron,
  Vertrek,
  Voorziening,
  Zoekvraag,
} from './types';

/** Zo lang mag de server erover doen om ook de openingstijden te geven, als we de zaken zelf al kennen. */
const GEDULD_MS = 800;

/** Enige toegang tot OV-data. Schermen weten niet welke bron erachter zit. */
export const ovService = {
  zoekHaltes: (tekst: string) => haalJson<Halte[]>('haltes', { zoek: tekst }),

  planReis: ({ van, via, naar, datum, tijd, moment, opties }: Zoekvraag, signal?: AbortSignal) =>
    haalJson<Reis[]>(
      'reizen',
      {
        van: van.id,
        via: via?.id,
        naar: naar.id,
        datum,
        tijd,
        moment,
        vervoer: opties.vervoer.join(','),
        zonderTrappen: opties.zonderTrappen,
        extraOverstaptijd: opties.extraOverstaptijd,
      },
      signal,
    ),

  treinstatus: (rit: string, station: string, vertrek: string, signal?: AbortSignal) =>
    haalJson<Treinstatus>('treinstatus', { rit, station, vertrek }, signal),

  treinOpPerron: (rit: string, station: string, moment: string, signal?: AbortSignal) =>
    haalJson<TreinOpPerron | null>('trein', { rit, station, moment }, signal),

  /** Adres van het zijaanzicht van een trein. */
  treinbeeld: (naam: string) => serverAdres(`treinbeeld/${encodeURIComponent(naam)}`),

  treinposities: (ritten: string[], signal?: AbortSignal) =>
    haalJson<Treinpositie[]>('treinposities', { ritten: ritten.join(',') }, signal),

  /** Stops als stationscode met spoor; de lijn loopt dan langs het juiste perron. */
  ritlijn: (stops: { station: string; spoor: string | null }[], signal?: AbortSignal) =>
    haalJson<Ritlijn | null>('ritlijn', { stops: stops.map(({ station, spoor }) => `${station}:${spoor ?? ''}`).join(',') }, signal),

  looproute: (station: string, van: string, naar: string, zonderTrappen: boolean, signal?: AbortSignal) =>
    haalJson<Looproute | null>('looproute', { station, van, naar, zonderTrappen }, signal),

  vertrekken: (station: string, signal?: AbortSignal) => haalJson<Vertrek[]>('vertrekken', { station }, signal),

  /** Bussen en trams bij een station; null als de tijden nu niet bekend zijn. */
  haltevertrekken: (station: string, signal?: AbortSignal) =>
    haalJson<Haltevertrek[] | null>('haltevertrekken', { station }, signal),

  weer: haalWeer,

  async plattegrond(station: string, signal?: AbortSignal): Promise<Plattegrond | null> {
    const vast = await vasteKaart(station);
    return vast?.plattegrond ?? haalJson<Plattegrond | null>('plattegrond', { station }, signal);
  },

  /** Straten, stoepen, water en gebouwen rond een station, om over te lopen en te tekenen. */
  async grond(station: string, signal?: AbortSignal): Promise<Grond> {
    const vast = await vasteKaart(station);
    if (vast) {
      const [ver, centrum] = await Promise.all([verreGrond(station), centrumBij(station)]);
      if (!ver) return vast.grond;
      return {
        wegdelen: [...vast.grond.wegdelen, ...ver.wegdelen],
        terrein: [...vast.grond.terrein, ...ver.terrein],
        ...(centrum && { paden: centrum.paden }),
      };
    }
    const [wegdelen, terrein] = await Promise.all([
      haalJson<Grond['wegdelen']>('wegdelen', { station }, signal),
      haalJson<Grond['terrein']>('terrein', { station }, signal),
    ]);
    return { wegdelen, terrein };
  },

  /** Winkels en diensten op het station. */
  async voorzieningen(station: string, signal?: AbortSignal): Promise<Voorziening[]> {
    const vers = haalJson<Voorziening[]>('voorzieningen', { station }, signal);
    const klok = new Promise<null>((los) => setTimeout(() => los(null), GEDULD_MS));
    const snel = await Promise.race([vers.catch(() => null), klok]);
    // Duurt het te lang, dan de zaken die we al kennen, zonder tijden. Kennen we dit station niet, dan toch wachten.
    return snel ?? (await vasteKaart(station))?.voorzieningen ?? vers;
  },
};
