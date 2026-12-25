import { haalJson } from './api/haalJson';
import type { Halte, Plattegrond, Reis, Treinstatus, TreinOpPerron, VoertuigPositie, Zoekvraag } from './types';

export interface Gebied {
  zuid: number;
  west: number;
  noord: number;
  oost: number;
}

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
        zonderTrappen: opties.zonderTrappen,
        extraOverstaptijd: opties.extraOverstaptijd,
      },
      signal,
    ),

  treinstatus: (rit: string, station: string, vertrek: string, signal?: AbortSignal) =>
    haalJson<Treinstatus>('treinstatus', { rit, station, vertrek }, signal),

  treinOpPerron: (rit: string, station: string, moment: string, signal?: AbortSignal) =>
    haalJson<TreinOpPerron | null>('trein', { rit, station, moment }, signal),

  voertuigen: (gebied: Gebied, signal?: AbortSignal) =>
    haalJson<VoertuigPositie[]>('voertuigen', { ...gebied }, signal),

  plattegrond: (station: string, signal?: AbortSignal) =>
    haalJson<Plattegrond | null>('plattegrond', { station }, signal),
};
