import type { Punt } from '../../../spoor/spoorpad';

/** Laat punten weg die minder dan `recht` meter naast een rechte lijn liggen. Begin en eind blijven. */
export function vereenvoudig(punten: readonly Punt[], recht: number): Punt[] {
  const [a, b] = [punten[0]!, punten.at(-1)!];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let [verst, ver] = [0, recht];
  punten.forEach(([x, z], i) => {
    const af = Math.abs((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / lang;
    if (af > ver) [verst, ver] = [i, af];
  });
  return verst ? [...vereenvoudig(punten.slice(0, verst + 1), recht).slice(0, -1), ...vereenvoudig(punten.slice(verst), recht)] : [a, b];
}
