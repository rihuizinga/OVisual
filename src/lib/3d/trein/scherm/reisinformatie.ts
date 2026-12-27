import { stopsVanEtappe } from '../../rit/dienstregeling';
import type { Stopmoment } from '@/services/ov/types';
import type { Reisplan } from '../meerijden/meereis';
import type { Ritscherm } from './ritscherm';
import { bestemmingUit, maakSchermdienst } from './schermdienst';

/** Zo vaak vragen we onderweg de tijden opnieuw. */
export const VERS_MS = 60_000;

const zelfdeHaltes = (een: readonly Stopmoment[], ander: readonly Stopmoment[]) =>
  een.length === ander.length && een.every(({ halteId }, i) => halteId === ander[i]!.halteId);

interface Rit {
  /** "Intercity naar Venlo". */
  naam: string;
  plan: Pick<Reisplan, 'stops' | 'vers'>;
}

/** Tussen twee stations: de schermen in de trein, met steeds de nieuwste verwachte tijden en sporen van deze rit. */
export function maakReisinformatie({ naam, plan: { stops: begin, vers } }: Rit, zet: (scherm: Ritscherm) => void) {
  const toon = maakSchermdienst(zet);
  let stops = begin;
  let [gevraagd, gemeld]: [number | null, number | null] = [null, null];

  function vraag(nu: number) {
    gevraagd ??= nu;
    if (!vers || nu - gevraagd < VERS_MS) return;
    gevraagd = nu;
    vers().then((etappe) => {
      const nieuw = etappe && stopsVanEtappe(etappe);
      if (nieuw && zelfdeHaltes(nieuw, stops)) stops = nieuw;
      // Lukt het nu niet, dan blijft staan wat we wisten.
    }, () => {});
  }

  return {
    stops: () => stops,
    /** Verwachte aankomst op het volgende station, in milliseconden. */
    aankomst: () => gemeld ?? Date.parse(stops[1]!.verwacht),
    zetAankomst: (moment: number) => void (gemeld = moment),
    ververs(nu: number) {
      vraag(nu);
      toon(nu, () => ({ bestemming: bestemmingUit(naam), stops: stops.slice(1) }));
    },
  };
}
