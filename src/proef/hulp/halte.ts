import { zetGloed } from '@/lib/3d/licht/lampen';
import { maakNavigatie } from '@/lib/3d/navigatie';
import { zoekEtappe } from '@/lib/3d/rit/zoekEtappe';
import { isOndergronds } from '@/lib/3d/station/lagen';
import { bouwStationswereld } from '@/lib/3d/station/bouwStationswereld';
import { maakTreinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Treinopzet } from '@/lib/3d/trein/halte/sporen';
import { bouwGewoonStation } from '@/lib/3d/wereld/plaats/gewoonStation';
import { ovService } from '@/services/ov/ovService';
import { haalPlattegrond } from './plattegrondbron';

/** Bouwt een heel station met zijn treinen, zoals de wereld dat doet; uit de kaart alleen als er nog geen uitgewerkte versie is. */
export async function maakHalte(code: string, meer: Pick<Treinopzet, 'loop' | 'magMee' | 'bijMeerijden' | 'toneel'>) {
  const plattegrond = await haalPlattegrond(code);
  const station = bouwStationswereld(plattegrond, code, { algemeen: true }) ?? bouwGewoonStation(plattegrond);
  const navigatie = maakNavigatie(station);
  const treinen = maakTreinen({
    ...meer, station, plattegrond, navigatie,
    haalTrein: ({ rit, gepland }) => ovService.treinOpPerron(rit, code, gepland),
    rit: {
      etappe: (vertrek) => zoekEtappe(ovService, { id: code }, vertrek),
      lijn: (stops) => ovService.ritlijn(stops.map(({ halteId, spoor }) => ({ station: halteId, spoor }))),
    },
  });
  station.zetLampen(1);
  zetGloed(station.groep, 1);
  const verversTijden = async () => treinen.zetVertrekken(await ovService.vertrekken(code));
  await verversTijden();
  return { code, midden: plattegrond.station, station, navigatie, treinen, ondergronds: isOndergronds(plattegrond), verversTijden };
}

export type Halte = Awaited<ReturnType<typeof maakHalte>>;
