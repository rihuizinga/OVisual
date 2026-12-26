import type { Ruimte, Zone } from '../typen';
import { laagdoor, maakToeval } from '../klank/dsp';

interface Doorlaat {
  sterkte: number;
  hz: number;
}

export interface Akoestiek {
  /** Duur van de galm in seconden, hoeveel je ervan hoort en hoe helder die is. */
  galm: { sec: number; nat: number; hz: number } | null;
  zones: Record<Zone, Doorlaat>;
}

const OPEN: Doorlaat = { sterkte: 1, hz: 20_000 };
const TREIN_VAN_BUITEN: Doorlaat = { sterkte: 0.3, hz: 1100 };

/** Buiten is er geen galm: niets kaatst terug. */
export const AKOESTIEK: Record<Ruimte, Akoestiek> = {
  buiten: { galm: null, zones: { lucht: OPEN, station: OPEN, trein: TREIN_VAN_BUITEN } },
  hal: {
    galm: { sec: 1.3, nat: 0.2, hz: 4800 },
    zones: { lucht: { sterkte: 0.3, hz: 1300 }, station: OPEN, trein: TREIN_VAN_BUITEN },
  },
  ondergronds: {
    galm: { sec: 1.9, nat: 0.34, hz: 3400 },
    zones: { lucht: { sterkte: 0.05, hz: 420 }, station: OPEN, trein: TREIN_VAN_BUITEN },
  },
  trein: {
    galm: { sec: 0.2, nat: 0.1, hz: 3000 },
    zones: { lucht: { sterkte: 0.16, hz: 480 }, station: { sterkte: 0.24, hz: 900 }, trein: OPEN },
  },
};

/** Zit je in de trein met de deuren open, dan hoor je het perron: ook het fluitje van de conducteur. */
export const DEUREN_OPEN: Akoestiek['zones'] = {
  lucht: { sterkte: 0.4, hz: 1500 }, station: { sterkte: 0.6, hz: 3200 }, trein: OPEN,
};

const VROEG_MS = [11, 17, 23, 31, 43];

/** Rekent uit hoe een ruimte nagalmt: een paar losse weerkaatsingen en dan ruis die uitsterft, steeds doffer. */
export function galmGolf({ sec, hz }: NonNullable<Akoestiek['galm']>, rate: number): Float32Array<ArrayBuffer> {
  const toeval = maakToeval(500);
  const golf = new Float32Array(Math.max(1, Math.round(sec * rate)));
  const [helder, dof] = [laagdoor(hz, rate), laagdoor(hz * 0.35, rate)];
  for (let i = 0; i < golf.length; i++) {
    const deel = i / golf.length;
    const ruis = toeval() * 2 - 1;
    // 60 decibel zachter aan het eind; de laatste tien procent loopt uit naar nul.
    const uit = 10 ** (-3 * deel) * Math.min(1, (1 - deel) * 10) * Math.min(1, i / (0.008 * rate));
    golf[i] = (helder(ruis) * (1 - deel) + dof(ruis) * deel) * uit;
  }
  VROEG_MS.forEach((ms, nr) => {
    const plek = Math.round(ms * 0.001 * rate);
    if (plek < golf.length) golf[plek]! += (nr % 2 ? -0.5 : 0.5) / (nr + 1);
  });
  return golf;
}
