import { meet } from '@/lib/leven/opslag';
import type { Tas } from '@/lib/winkel/tas';
import type { Klank } from '@/lib/winkel/winkelstaat';
import { meldGekocht } from '@/lib/winkel/scherm';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats } from '../../../../wereld/typen';
import { IK } from '../../../../winkel/bouwWinkel';
import { maakKraam } from '../../../../winkel/kraam/kraam';
import { KANTINE } from './meubels';
import { HAL_Y, plek } from './plan';

export interface Verkoop {
  tas: Tas;
  neemAfval: () => void;
  bijMelding: (tekst: string) => void;
  bijKlank: (klank: Klank, plaats: Plaats) => void;
}

export const KAART = ['broodje-kaas', 'koffie', 'appelflap', 'broodje-hummus', 'cappuccino', 'donut'] as const;

/** Rechts na binnenkomst. De klant kijkt naar de westwand, haaks op de voorrand van de bar. */
export function maakKantine([ox, oz]: Punt, { tas, neemAfval, bijMelding, bijKlank }: Verkoop) {
  const { u, v, half } = KANTINE;
  const [x, z] = plek(u + half[0], v);
  const [ax, az] = plek(u, v);
  const bar = { x: x + ox, z: z + oz, y: HAL_Y, hoek: Math.atan2(ax - x, z - az) };
  return maakKraam({
    id: 'tu-kantine', naam: 'Coffee Star', plek: bar, waren: KAART,
    tasruimte: tas.ruimte, bijMelding, bijKlank: (klank) => bijKlank(klank, bar),
    bijGekocht(wie, producten, bon) {
      if (wie !== IK) return;
      tas.stop(...producten);
      const verdiend = meet({ bar: 1 });
      bijMelding([meldGekocht(producten, bon), verdiend].filter(Boolean).join(' '));
    },
    bijBonnetje(wie) {
      if (wie !== IK) return;
      tas.houdAfval('bonnetje');
      neemAfval();
    },
  });
}
