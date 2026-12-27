import type { Rijstand } from '@/lib/3d/bus/binnen/ligging';
import type { RijdendeBus } from '@/lib/3d/bus/vloot/bus';
import type { Busgeluid } from '@/lib/3d/bus/vloot/passagier';
import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { maakSpoorEnWater } from './spoorEnWater';
import type { maakStraatklank } from './straat';

/** Zoveel knikt een tram minstens tussen twee bakken als zijn wielen zingen, in radialen. */
const BOCHT = 0.06;

type Klinker = Pick<Geluid, 'speel'> & Pick<ReturnType<typeof maakStraatklank>, 'volgBus' | 'bus'>
  & Pick<ReturnType<typeof maakSpoorEnWater>, 'volgTram' | 'rails'>;

export function inBocht({ bakken = [] }: Rijstand): boolean {
  return bakken.some(({ stand }, i) => {
    const knik = i > 0 ? stand.hoek - bakken[i - 1]!.stand.hoek : 0;
    return Math.abs(Math.atan2(Math.sin(knik), Math.cos(knik))) > BOCHT;
  });
}

/** Laat bussen en trams horen: het rijden, de deuren, de gong, de stopknop en het piepje van je kaart. */
export function maakBusklank({ speel, volgBus, bus: bijBus, volgTram, rails }: Klinker) {
  return {
    /** Zolang hij er is. Geeft terug hoe je hem weer stil maakt. */
    volg({ soort, vertrek, stand, rit }: Pick<RijdendeBus, 'soort' | 'vertrek' | 'stand' | 'rit'>, binnen: () => boolean) {
      if (soort.naam === 'bus') return volgBus(vertrek.rit, () => ({ plek: stand(), snelheid: rit.snel, binnen: binnen() }));
      return volgTram(vertrek.rit, () => ({ plek: stand(), snelheid: rit.snel, binnen: binnen(), inBocht: inBocht(stand()) }));
    },
    speel(wat: Busgeluid, plek: Plaats, soort: RijdendeBus['soort']['naam'], binnen: boolean) {
      if (wat === 'kaartpiep') return speel(wat, plek, binnen ? 'trein' : 'station');
      if (wat === 'deur' && soort === 'tram') return rails('tramdeur', plek, binnen);
      bijBus(wat, plek, binnen);
    },
  };
}
