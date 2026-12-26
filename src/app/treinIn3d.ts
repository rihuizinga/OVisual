import type { TreinInStation } from '@/features/station3d';
import type { Etappe, Stopmoment } from '@/services/ov/types';
import type { Overstap } from '@/services/ov/useLooproute';

export type { TreinInStation };

/** De vertrekkende trein van een etappe, met de volgende stop als rijrichting. */
export function treinIn3d({ naam, ritnummer, richting, vertrek, tussenstops, aankomst, drukte }: Etappe) {
  const trein: TreinInStation | null = ritnummer === null ? null : {
    rit: ritnummer,
    moment: vertrek.gepland,
    spoor: vertrek.spoor,
    drukte,
    richting: (tussenstops[0] ?? aankomst).plek,
    vertrek: vertrek.spoor === null ? null : {
      spoor: vertrek.spoor,
      gepland: vertrek.gepland,
      verwacht: vertrek.verwacht,
      bestemming: richting ?? aankomst.halte,
      via: [...tussenstops.map(({ halte }) => halte), ...(richting && richting !== aankomst.halte ? [aankomst.halte] : [])],
      treinsoort: naam,
    },
  };
  return { station: { id: vertrek.halteId, naam: vertrek.halte }, trein };
}

/** Looproute tussen aankomst- en vertrekspoor, als dat verschillende sporen zijn. */
export function overstapTussen(aankomst: Stopmoment | undefined, vertrek: Stopmoment, zonderTrappen: boolean): Overstap | null {
  if (!aankomst?.spoor || !vertrek.spoor || aankomst.spoor === vertrek.spoor) return null;
  return { station: vertrek.halteId, van: aankomst.spoor, naar: vertrek.spoor, zonderTrappen };
}
