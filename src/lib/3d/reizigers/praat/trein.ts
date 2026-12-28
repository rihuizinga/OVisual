import { KRAMEN, type Balie, type Omgeving, type Plek } from '@/lib/gesprek';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Weer } from '@/services/ov/types';
import type { Vertrektijd } from '../bezetting';

const MINUUT_MS = 60_000;

/** De eerstvolgende trein, van dit spoor of van alle sporen samen. Wat de vervoerder niet meldt, blijft weg. */
export function treinVan(vertrekken: readonly Vertrektijd[], moment: number, vanSpoor?: string): Partial<Omgeving> {
  const [trein] = vertrekken
    .filter(({ spoor, verwacht }) => (vanSpoor === undefined || spoor === vanSpoor) && Date.parse(verwacht) > moment)
    .sort((a, b) => Date.parse(a.verwacht) - Date.parse(b.verwacht));
  if (!trein) return {};
  const { bestemming, gepland, spoor, verwacht } = trein;
  const vertragingMin = gepland && Math.max(0, Math.round((Date.parse(verwacht) - Date.parse(gepland)) / MINUUT_MS));
  return {
    vertrek: nederlandseTijd(new Date(verwacht)).tijd.slice(0, 5),
    ...(spoor && { spoor }), ...(bestemming && { bestemming }), ...(typeof vertragingMin === 'number' && { vertragingMin }),
  };
}

interface AanBalie {
  station?: { code: string; naam: string };
  weer: Weer | null;
  vertrekken: readonly Vertrektijd[];
  moment: number;
}

function plekVan(balie: Balie): Plek {
  if (balie === 'fietswinkel') return 'stalling';
  return KRAMEN.some((kraam) => kraam === balie) ? 'buiten' : 'hal';
}

/** Wat er klopt voor wie achter een balie of marktkraam staat. Alleen de reisinformatie heeft een scherm met treinen. */
export function omgevingAanBalie(balie: Balie, { station, weer, vertrekken, moment }: AanBalie): Omgeving {
  return {
    moment: new Date(moment), plek: plekVan(balie), weer, bij: [balie], heeft: [],
    ...(station && { station }),
    ...(balie === 'reisinfobalie' && treinVan(vertrekken, moment)),
  };
}
