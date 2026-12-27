import type { Punt } from '../../spoor/spoorpad';
import { oppervlak } from '@/lib/wegen/grenzen';

export type Driehoek = [Punt, Punt, Punt];

/** Deelt een bolle vorm langs de lijn a-b. */
function deel(vorm: readonly Punt[], a: Punt, b: Punt): { binnen: Punt[]; buiten: Punt[] } {
  const kant = ([x, z]: Punt) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const [binnen, buiten]: [Punt[], Punt[]] = [[], []];
  vorm.forEach((p, i) => {
    const q = vorm[(i + 1) % vorm.length]!;
    const [kp, kq] = [kant(p), kant(q)];
    if (kp >= 0) binnen.push(p);
    if (kp <= 0) buiten.push(p);
    if (kp * kq >= 0) return;
    const t = kp / (kp - kq);
    const snede: Punt = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    binnen.push(snede);
    buiten.push(snede);
  });
  return { binnen, buiten };
}

/** Deelt een bolle vorm in driehoeken. */
export const waaier = (vorm: readonly Punt[]): Driehoek[] =>
  vorm.slice(2).map((punt, i): Driehoek => [vorm[0]!, vorm[i + 1]!, punt]).filter((vlak) => Math.abs(oppervlak(vlak)) > 1e-5);

interface Kader { vanX: number; totX: number; vanZ: number; totZ: number }

function kaderVan(punten: readonly Punt[]): Kader {
  const [xs, zs] = [punten.map(([x]) => x), punten.map(([, z]) => z)];
  return { vanX: Math.min(...xs), totX: Math.max(...xs), vanZ: Math.min(...zs), totZ: Math.max(...zs) };
}

const raakt = (a: Kader, b: Kader) => a.vanX < b.totX && b.vanX < a.totX && a.vanZ < b.totZ && b.vanZ < a.totZ;

/** Haalt bolle openingen uit driehoeken, zoals een trap die door de stoep naar beneden gaat. */
export function snijUit(vlakken: Driehoek[], openingen: readonly Punt[][]): Driehoek[] {
  for (const opening of openingen) {
    const [kader, met] = [kaderVan(opening), oppervlak(opening) > 0 ? opening : [...opening].reverse()];
    vlakken = vlakken.flatMap((vlak) => {
      if (!raakt(kader, kaderVan(vlak))) return [vlak];
      const uit: Driehoek[] = [];
      let rest: Punt[] = vlak;
      for (let i = 0; i < met.length && rest.length > 2; i++) {
        const { binnen, buiten } = deel(rest, met[i]!, met[(i + 1) % met.length]!);
        uit.push(...waaier(buiten));
        rest = binnen;
      }
      return uit;
    });
  }
  return vlakken;
}

/** Houdt alleen over wat binnen een bolle vorm ligt. */
export function snijBinnen(vlakken: readonly Driehoek[], vorm: readonly Punt[]): Driehoek[] {
  const [kader, met] = [kaderVan(vorm), oppervlak(vorm) > 0 ? vorm : [...vorm].reverse()];
  return vlakken.filter((vlak) => raakt(kader, kaderVan(vlak))).flatMap((vlak) =>
    waaier(met.reduce<Punt[]>((rest, a, i) => (rest.length > 2 ? deel(rest, a, met[(i + 1) % met.length]!).binnen : []), vlak)));
}

export const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Houdt alleen over wat binnen een vierkant van twee keer `straal` rond het midden ligt. */
export function snijBij(vlakken: Driehoek[], straal: number): Driehoek[] {
  const r = straal;
  const hoeken = vierkant(r);
  return vlakken.flatMap((vlak) => {
    if (vlak.every(([x, z]) => Math.abs(x) <= r && Math.abs(z) <= r)) return [vlak];
    let rest: Punt[] = vlak;
    for (let i = 0; i < 4 && rest.length > 2; i++) rest = deel(rest, hoeken[i]!, hoeken[(i + 1) % 4]!).binnen;
    return waaier(rest);
  });
}
