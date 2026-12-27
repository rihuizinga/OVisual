import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from '../hulp/rij';

/** Vier mensen die klappen, met de handen dicht, half open, open en zittend. In de console: `zet(open)` voor allemaal. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 3) * 7919);
  const standen = [0, 0.5, 1, 0] as const;
  const wie = (i: number) => willekeurigUiterlijk(toeval, { koud: i % 2 === 0, leeftijd: i === 1 ? 'kind' : 'volwassen' });
  const rol = standen.map((klap, i): Rol => [wie(i), { gebaar: 'klappen', klap, gezicht: 'blij', zit: i === 3 }]);
  toonRij(canvas, rol);
  Object.assign(window, { zet: (klap: number) => rol.forEach(([, houding]) => Object.assign(houding, { klap })) });
}
