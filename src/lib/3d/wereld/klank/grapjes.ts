import type { Grapbron } from '@/lib/3d/geluid/omroep/grapjes';
import type { Grapmoment } from '@/lib/3d/geluid/omroep/stationsomroep';
import { past, type Omroepgrapje } from '@/lib/gesprek';
import type { Weer } from '@/services/ov/types';

interface Omgeving {
  laad: () => Promise<readonly Omroepgrapje[]>;
  /** Code van het station waar je bent. */
  station: string;
  weer: () => Weer | null;
  klok?: () => number;
}

/** Tussen welkom en aankomst roept niemand iets om; wat bij onderweg hoort, past ook als de trein net rijdt. */
const PAST_BIJ: Partial<Record<NonNullable<Omroepgrapje['bij']>, Grapmoment['bij']>> = {
  welkom: 'welkom', onderweg: 'welkom', aankomst: 'aankomst',
};

/** Zoekt de grapjes die nu kloppen: bij dit moment, dit weer en dit station. De teksten komen pas binnen bij de eerste omroep. */
export function maakGrapbron({ laad, station, weer, klok = Date.now }: Omgeving): Grapbron {
  let grapjes: readonly Omroepgrapje[] | null = null;
  return ({ plek, grap }) => {
    if (!grapjes) {
      grapjes = [];
      laad().then((alle) => (grapjes = alle), () => {});
    }
    if (!grap) return [];
    const omgeving = {
      moment: new Date(klok()), plek: plek === 'trein' ? 'trein' : 'perron', weer: weer(), vertragingMin: grap.laat,
      drukte: grap.drukte,
      station: { code: grap.station ?? station, naam: '' },
    } as const;
    return grapjes.filter((een) => een.plek.includes(plek) && (!een.bij || PAST_BIJ[een.bij] === grap.bij) && past(een.als, omgeving));
  };
}
