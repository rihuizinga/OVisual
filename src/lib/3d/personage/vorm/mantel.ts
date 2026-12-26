import { plekOpArm, ARMHOEK } from './skelet';
import { tast, type V3, type Veld } from './veld';

/** Kijkrichting bij u: 0 is voor, 0,25 is rechts, 0,5 is achter. `dicht` legt meer punten aan de voorkant. */
export const rondom = (u: number, dicht = 0): [number, number] => {
  const hoek = u * Math.PI * 2;
  const h = hoek - Math.sin(hoek) * dicht;
  return [Math.sin(h), -Math.cos(h)];
};

interface Omhulsel {
  veld: Veld;
  /** Midden van de koepel; daaronder zakt de as recht omlaag. */
  midden: V3;
  /** Hoogte van de onderrand. */
  tot: number;
  /** Hoe ver de as per meter naar achteren (+) of voren (-) schuift. */
  helling?: number;
  /** Deel van de rijen voor de koepel. */
  koepel?: number;
  /** Laagste hoek van de top, om een halsopening vrij te houden; 1 is een dichte top. */
  top?: number;
  dicht?: number;
  ver?: number;
}

/** Trekt een vel strak om een veld: een koepel boven en ringen eronder. */
export function omhul({ veld, midden, tot, helling = 0, koepel = 0.4, top = 1, dicht = 0, ver = 0.5 }: Omhulsel) {
  return (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u, dicht);
    if (v < koepel) {
      const hoogte = (1 - v / koepel) * top * (Math.PI / 2);
      const r: V3 = [rx * Math.cos(hoogte), Math.sin(hoogte), rz * Math.cos(hoogte)];
      const t = tast(veld, midden, r, ver);
      return [midden[0] + r[0] * t, midden[1] + r[1] * t, midden[2] + r[2] * t];
    }
    const zak = ((v - koepel) / (1 - koepel)) * (midden[1] - tot);
    const van: V3 = [midden[0], midden[1] - zak, midden[2] + helling * zak];
    const t = tast(veld, van, [rx, 0, rz], ver);
    return [van[0] + rx * t, van[1], van[2] + rz * t];
  };
}

/** Lijn door punten [plek, straal], zacht verbonden. */
export function verloop(punten: readonly (readonly [number, number])[], t: number): number {
  let i = 1;
  while (i < punten.length - 1 && t > punten[i]![0]) i++;
  const [a, b] = [punten[i - 1]!, punten[i]!];
  const [voor, na] = [punten[i - 2] ?? a, punten[i + 1] ?? b];
  const h = b[0] - a[0];
  const s = Math.min(1, Math.max(0, (t - a[0]) / h));
  const helling = (p: readonly [number, number], q: readonly [number, number]) => (q[0] === p[0] ? 0 : (q[1] - p[1]) / (q[0] - p[0]));
  const [ma, mb] = [helling(voor, b) * h, helling(a, na) * h];
  const [s2, s3] = [s * s, s * s * s];
  return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * ma + (3 * s2 - 2 * s3) * b[1] + (s3 - s2) * mb;
}

type Straal = (langs: number, u: number) => number;

/** Koker langs de rechterarm, van `van` tot `tot` meter vanaf de schouder. */
export function armkoker(van: number, tot: number, straal: Straal, plat = 1) {
  const [c, s] = [Math.cos(ARMHOEK), Math.sin(ARMHOEK)];
  return (u: number, v: number): V3 => {
    const langs = van + (tot - van) * v;
    const [x, y, z] = plekOpArm(langs);
    const [rx, rz] = rondom(u);
    const r = straal(langs, u);
    return [x + rx * r * c * plat, y + rx * r * s * plat, z + rz * r];
  };
}
