import type { Coordinaat, Weer } from '@/services/ov/types';
import { zonnestand } from '@/lib/tijd/zon';
import { bepaalSfeer, filmischeSfeer, type Sfeer } from '../../licht/sfeer';
import { begrens } from '../zoom';

/** Vanaf de grond zie je het echte licht van nu; vanaf deze hoogte is het altijd licht genoeg om de weg te vinden. */
const [LAAG_M, HOOG_M] = [12, 110];
/** Zo ver kijk je op grote hoogte. */
const VERTE: Sfeer['nevel'] = [1200, 8000];
/** Elke stap kost rekenwerk, dus niet elk beeld. */
export const LICHTSTAPPEN = 10;

export const lichtstap = (hoogte: number) => Math.round(begrens((hoogte - LAAG_M) / (HOOG_M - LAAG_M), 0, 1) * LICHTSTAPPEN);

const meng = (a: number, b: number, t: number) => a + (b - a) * t;

/** Licht en lucht voor dit moment, deze plek en deze hoogte (als `lichtstap`). */
export function sfeerOp(moment: number, plek: Coordinaat, weer: Weer | null, stap: number): Sfeer {
  const zon = zonnestand(moment, plek);
  const echt = bepaalSfeer(zon, weer);
  const t = stap / LICHTSTAPPEN;
  if (t === 0) return echt;
  const film = filmischeSfeer(zon, weer);
  return {
    ...echt,
    zon: echt.zon.lerp(film.zon, t).normalize(),
    boven: echt.boven.lerp(film.boven, t),
    horizon: echt.horizon.lerp(film.horizon, t),
    licht: echt.licht.lerp(film.licht, t),
    lichtsterkte: meng(echt.lichtsterkte, film.lichtsterkte, t),
    hemelsterkte: meng(echt.hemelsterkte, film.hemelsterkte, t),
    lampen: meng(echt.lampen, film.lampen, t),
    sterren: echt.sterren * (1 - t),
    bewolking: meng(echt.bewolking, film.bewolking, t),
    nevel: [meng(echt.nevel[0], VERTE[0], t), meng(echt.nevel[1], VERTE[1], t)],
  };
}
