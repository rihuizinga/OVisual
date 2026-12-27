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

const schuif = (stop: Stopmoment, ms: number): Stopmoment =>
  (ms > 0 ? { ...stop, verwacht: new Date(Date.parse(stop.verwacht) + ms).toISOString() } : stop);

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

  const aankomst = () => gemeld ?? Date.parse(stops[1]!.verwacht);

  return {
    stops: () => stops,
    /** Verwachte aankomst op het volgende station, in milliseconden. */
    aankomst,
    zetAankomst: (moment: number) => void (gemeld = moment),
    /** `vroegst` is wanneer deze trein er op zijn vroegst is. Haalt hij de verwachte tijd niet meer, dan staat dat ook op het scherm. */
    ververs(nu: number, vroegst = nu) {
      vraag(nu);
      toon(nu, () => ({ bestemming: bestemmingUit(naam), stops: stops.slice(1).map((stop) => schuif(stop, vroegst - aankomst())) }));
    },
  };
}
