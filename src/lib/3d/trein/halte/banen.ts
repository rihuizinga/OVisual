import { zelfdeSpoor } from '@/lib/spoor';
import type { Coordinaat, Plattegrond } from '@/services/ov/types';
import { schuifLangsPerron } from '../../rit/langsPerron';
import { perronkant } from '../../rit/perronkant';
import { maakPadzoeker, maakSpoorpad, middenVanTrein, type Punt, type Spoorpad } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import type { Stationswereld } from '../../station/typen';
import type { Treinwereld } from '../treinwereld';
import type { Baanplek } from './haltetrein';

export type Haltestation = Pick<Stationswereld, 'sporen' | 'perrons' | 'basis'>;

/** De baan door het station in de rijrichting, met het midden van de trein op de stopplek. */
function legBaan(pad: Spoorpad, doel: Punt, lengte: number): Baanplek {
  const midden = middenVanTrein(pad, lengte);
  const { x, z, dx, dz } = maakPadzoeker(pad.punten)(midden);
  const mee = (doel[0] - x) * dx + (doel[1] - z) * dz > 0;
  const plekOp = maakPadzoeker(mee ? pad.punten : [...pad.punten].reverse());
  return { plekOp, stop: (mee ? midden : pad.lengte - midden) + lengte / 2 };
}

/** Zoekt per spoornummer de lijn, en aan welke kant het perron ligt. */
export function maakBanen(station: Haltestation, plattegrond: Plattegrond) {
  const naar = maakProjectie(plattegrond.station);
  const opKaart = ({ lat, lng }: Coordinaat) => naar([lat, lng]);
  function padVan(spoor: string): Spoorpad | null {
    const bord = plattegrond.nummers.find(({ soort, nummer }) => soort === 'trein' && zelfdeSpoor(spoor, nummer));
    return bord ? maakSpoorpad(station.sporen, opKaart(bord.plek)) : null;
  }

  function zoek(spoor: string, richting: Coordinaat, trein: Treinwereld): Baanplek | null {
    const pad = padVan(spoor);
    if (!pad) return null;
    const baan = legBaan(pad, opKaart(richting), trein.lengte);
    const plekken = Array.from({ length: 9 }, (_, i) => baan.plekOp(baan.stop - trein.lengte / 2 + (i - 4) * 8));
    const perrons = station.perrons.map(({ vlak }) => [...vlak]);
    const kant = perronkant(plekken, perrons);
    // De trein telt van voor naar achter, dus voor hem zijn rechts en links andersom.
    trein.zetKant(kant && (kant === 1 ? -1 : 1));
    return kant ? { ...baan, stop: schuifLangsPerron(baan, trein.lengte, kant, perrons) } : baan;
  }

  return { zoek, kent: (spoor: string) => padVan(spoor) !== null };
}
