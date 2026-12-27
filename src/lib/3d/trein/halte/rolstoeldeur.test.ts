import { describe, expect, test } from 'vitest';
import type { Stand } from '../../wereld/typen';
import type { Treinwereld } from '../treinwereld';
import { kiesConducteursdeur } from '../deurplekken';
import { PERRON_HOOGTE } from '../loopvlakken';
import { PROEFTREINEN, proefdeel } from '../plan/proeftrein';
import { vindRolstoelplekken } from '../plan/rolstoelplek';
import { dichtsteDeur, instapknop } from './instapdeur';
import { ANDERE_DEUR, PLANK_NODIG, PLEK_ONBEKEND } from './rolstoeldeur';

/** Een trein langs de x-as met deuren op 10 en 30 meter; het perron ligt aan de kant van z = 1,4. */
function maakTrein(rolstoelplekken: Stand[]) {
  const deur = (x: number) => ({ id: `deur-${x}`, groep: 'gewoon', stand: 1, beweging: 'open', plaats: { x, y: PERRON_HOOGTE, z: 1.4 } });
  return {
    kant: 1, rolstoelplekken, deurstaten: () => [deur(10), deur(30)], hoekInWereld: (_: number, hoek: number) => hoek,
    naarTrein: ({ x, y, z }: Stand) => ({ langs: x, opzij: z, hoogte: y }),
    naarWereld: ({ langs, opzij, hoogte }: { langs: number; opzij: number; hoogte: number }) => ({ x: langs, y: hoogte, z: opzij }),
  } as unknown as Treinwereld;
}

const plek = (hoogte: number): Stand => ({ x: 30, y: hoogte, z: -0.6, hoek: Math.PI });
const bij = (x: number) => ({ x, y: PERRON_HOOGTE, z: 2.3 });

function knop(trein: Treinwereld, x: number) {
  const doelen: Stand[] = [];
  const loop = (doel: Stand) => void doelen.push(doel);
  const ding = instapknop({ trein, naam: 'Sprinter', ikBinnen: false, instappen: true, inRolstoel: true, loop }, bij(x));
  ding?.handelingen().forEach(({ doe }) => doe());
  return { reden: ding?.reden?.() ?? null, doelen };
}

describe('instappen met een rolstoel', () => {
  test('je gaat naar de deur met een rolstoelplek, ook als een andere dichterbij is', () => {
    const trein = maakTrein([plek(PERRON_HOOGTE)]);
    expect(dichtsteDeur(trein, bij(11))?.id).toBe('deur-10');
    expect(dichtsteDeur(trein, bij(11), false, true)).toMatchObject({ id: 'deur-30', binnen: plek(PERRON_HOOGTE) });
    expect(knop(trein, 30)).toEqual({ reden: null, doelen: [plek(PERRON_HOOGTE)] });
  });

  test('kan het niet bij deze deur, dan zegt de knop waarom', () => {
    expect(knop(maakTrein([plek(PERRON_HOOGTE)]), 10)).toEqual({ reden: ANDERE_DEUR, doelen: [] });
    expect(knop(maakTrein([plek(0.96)]), 30)).toEqual({ reden: PLANK_NODIG, doelen: [] });
    expect(knop(maakTrein([]), 30)).toEqual({ reden: PLEK_ONBEKEND, doelen: [] });
  });

  test('de conducteur houdt de deur met de rolstoelplek vrij', () => {
    for (const beeld of PROEFTREINEN) {
      const { plan } = proefdeel(beeld);
      const plekken = vindRolstoelplekken(beeld, plan);
      const { van, tot } = plan.deuren[kiesConducteursdeur(plan.deuren, plan.lengte, plekken)]!;
      expect(plekken.filter(({ langs }) => langs > van && langs < tot)).toEqual([]);
    }
    expect(kiesConducteursdeur([{ van: 1, tot: 2 } as never], 3, [{ langs: 1.5 }])).toBe(0);
  });
});
