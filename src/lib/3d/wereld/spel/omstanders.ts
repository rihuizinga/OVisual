import { maakDrukte, type Omstander } from '../../navigatie';
import type { Hindernis, Houding, Plaats } from '../typen';

/** Op de fiets moet je iemand van negen meter ver al zien. */
const [DICHTBIJ_M, ELKE_S] = [9, 0.5];
/** Hoger dan dit houdt de camera tegen. Iets lager, zoals een plantenbak, staat nog wel voor je personage. */
const [HOOG_M, LAAG_M] = [1.4, 1.15];

const omstander = ({ x, y, z, hoek, snelheid }: Houding): Omstander =>
  ({ plek: { x, y, z }, vx: Math.sin(hoek) * snelheid, vz: -Math.cos(hoek) * snelheid });

/** De mensen vlak om je heen, zodat jij en zij niet door elkaar heen lopen. */
export function maakOmstanders(mensen: () => readonly { houding: Houding }[]) {
  const drukte = maakDrukte();
  return {
    drukte,
    ververs(ik: Plaats) {
      const bij = mensen().filter(({ houding }) => Math.hypot(houding.x - ik.x, houding.z - ik.z) < DICHTBIJ_M);
      drukte.zet(bij.map(({ houding }) => omstander(houding)));
    },
  };
}

/**
 * Houdt bij wat er om je heen staat: `dicht` zijn schappen, kasten en automaten waar de camera niet doorheen mag (door glas wel),
 * en `laag` is alles waar hij van bovenaf op kan kijken, dus ook die hoge kasten.
 */
export function maakKasten({ dicht, laag }: Record<'dicht' | 'laag', Hindernis[]>, alles: () => readonly Hindernis[]) {
  let wacht = 0;
  return (sec: number, ik: Plaats) => {
    wacht -= sec;
    if (wacht > 0) return;
    wacht = ELKE_S;
    const bij = alles().filter(({ vlak, van, tot }) =>
      tot - van >= LAAG_M && Math.abs(van - ik.y) < 1 && vlak.some(([x, z]) => Math.hypot(x - ik.x, z - ik.z) < DICHTBIJ_M));
    const isHoog = ({ van, tot }: Hindernis) => tot - van >= HOOG_M;
    dicht.splice(0, dicht.length, ...bij.filter((ding) => isHoog(ding) && !ding.glas));
    laag.splice(0, laag.length, ...bij);
  };
}
