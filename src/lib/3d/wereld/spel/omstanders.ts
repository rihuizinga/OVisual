import { maakDrukte, type Omstander } from '../../navigatie';
import type { Hindernis, Houding, Plaats } from '../typen';

const [DICHTBIJ_M, ELKE_S] = [6, 0.5];
/** Lager dan dit kijkt de camera eroverheen. */
const HOOG_M = 1.4;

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

/** Houdt `dicht` gevuld met de schappen, kasten en automaten om je heen, waar de camera niet doorheen mag. */
export function maakKasten(dicht: Hindernis[], alles: () => readonly Hindernis[]) {
  let wacht = 0;
  return (sec: number, ik: Plaats) => {
    wacht -= sec;
    if (wacht > 0) return;
    wacht = ELKE_S;
    const bij = alles().filter(({ vlak, van, tot }) =>
      tot - van >= HOOG_M && Math.abs(van - ik.y) < 1 && vlak.some(([x, z]) => Math.hypot(x - ik.x, z - ik.z) < DICHTBIJ_M));
    dicht.splice(0, dicht.length, ...bij);
  };
}
