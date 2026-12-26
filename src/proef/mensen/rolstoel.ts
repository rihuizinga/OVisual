import { maakToeval } from '@/lib/3d/mensen/bezetting';
import type { Personagehouding } from '@/lib/3d/personage/beweging/beweger';
import { DUWT_OP_M } from '@/lib/3d/personage/beweging/rolstoel/rolstoel';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from '../hulp/rij';

const KLEUREN = ['#b8332f', '#2f7f86', '#d99a2b', '#3d4c8a'];

/** Zelf rijden, geduwd worden, wachten en op de plek draaien. In de console: `ga(seconden)`. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 3) * 7919);
  const inStoel = (i: number): Uiterlijk => {
    const u = willekeurigUiterlijk(toeval);
    return { ...u, accessoires: { ...u.accessoires, rolstoel: KLEUREN[i]!, inHand: i === 2 ? 'telefoon' : 'niets' } };
  };
  const begin = (x: number, meer: Partial<Personagehouding> = {}): Partial<Personagehouding> =>
    ({ x, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'staan', ...meer });
  const rol: Rol[] = [
    [inStoel(0), begin(-2.4, { gebaar: 'lopen', snelheid: 1.1 })],
    [inStoel(1), begin(-0.8, { gebaar: 'lopen', snelheid: 1, geduwd: true })],
    [willekeurigUiterlijk(toeval), begin(-0.8, { gebaar: 'lopen', snelheid: 1, duwt: true, z: DUWT_OP_M })],
    [inStoel(2), begin(0.8)],
    [inStoel(3), begin(2.4, { gebaar: 'lopen', snelheid: 0 })],
  ];
  const figuren = toonRij(canvas, rol, 1);
  Object.assign(window, {
    ga(sec: number) {
      for (let t = 0; t < sec; t += 1 / 60) {
        rol.forEach(([, h], i) => {
          h.z! -= h.snelheid! / 60;
          if (i === 4) h.hoek! += 1 / 60;
          figuren.zet(i, h as Personagehouding, 1 / 60);
        });
      }
      return rol.map(([, h]) => [h.x, h.z]);
    },
  });
}
