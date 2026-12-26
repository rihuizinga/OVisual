import { MATERIAAL, type Tegeluitkomst, type Tegelvorm } from '../typen';

const GRIJS = [168, 163, 154] as const;

/** Gebouwen zonder ramen of dakpannen, voor een tegel die we niet begrijpen. Kapotte driehoeken vallen weg. */
export function maakKaal({ plek, index, gebouw }: Tegelvorm): Tegeluitkomst {
  const isHeel = (hoek: number) => {
    const p = index[hoek]! * 3;
    return Number.isFinite((plek[p] ?? NaN) + (plek[p + 1] ?? NaN) + (plek[p + 2] ?? NaN));
  };
  const heel = Array.from({ length: Math.floor(index.length / 3) }, (_, i) => i * 3)
    .filter((i) => isHeel(i) && isHeel(i + 1) && isHeel(i + 2));
  const aantal = heel.length * 3;
  const uit: Tegeluitkomst = {
    plek: new Float32Array(aantal * 3), normaal: new Float32Array(aantal * 3), gebouw: new Float32Array(aantal),
    vlak: new Float32Array(aantal * 4), rand: new Float32Array(aantal * 3).fill(63), verf: new Uint8Array(aantal * 4),
    detail: new Uint8Array(aantal * 4),
  };
  heel.forEach((begin, d) => {
    const hoek = (k: number) => {
      const p = index[begin + k]! * 3;
      return [plek[p]!, plek[p + 1]!, plek[p + 2]!];
    };
    const [a, b, c] = [hoek(0), hoek(1), hoek(2)] as const;
    const [u, v] = [b.map((w, i) => w - a[i]!), c.map((w, i) => w - a[i]!)];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const lengte = Math.hypot(...n) || 1;
    [a, b, c].forEach((punt, k) => {
      const h = d * 3 + k;
      uit.plek.set(punt, h * 3);
      uit.normaal.set(n.map((w) => w / lengte), h * 3);
      uit.gebouw[h] = gebouw[index[begin + k]!] ?? 0;
      uit.verf.set([...GRIJS, MATERIAAL.stuc], h * 4);
    });
  });
  return uit;
}
