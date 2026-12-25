import { haalJson } from './api/haalJson';
import type { Halte, Reis, Zoekvraag } from './types';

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
};
