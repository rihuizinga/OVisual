import type { Cel, Vloerdeel } from '../cellen';
import { sleutel, vakVan, VAK_M } from '../vakken';

const DEURSTAP_M = 0.2;
const VOOR_DEUR_M = 0.7;

type Punt2 = readonly [x: number, z: number];

interface Middenlijnen {
  /** Punten op de middenlijnen, per vak; die in de lengte staan voorop. */
  perVak: ReadonlyMap<number, readonly Punt2[]>;
  /** Waar het midden van een ander deurtje dit midden kruist. */
  kruising: (ander: Vloerdeel) => Punt2;
}

function zoekMiddenlijnen({ vlak, inTrein }: Vloerdeel): Middenlijnen {
  const hoeken = Array.from({ length: vlak.length / 2 }, (_, i): Punt2 => [vlak[i * 2]!, vlak[i * 2 + 1]!]);
  const zijden = hoeken.map(([x, z], i) => {
    const [a, b] = hoeken[(i + 1) % hoeken.length]!;
    return { dx: a - x, dz: b - z, lang: Math.hypot(a - x, b - z) };
  });
  const { dx, dz, lang } = zijden.reduce((langste, zijde) => (zijde.lang > langste.lang ? zijde : langste));
  const [rx, rz] = [dx / lang, dz / lang];
  const bereik = (maten: number[]) => [Math.min(...maten) - VOOR_DEUR_M, Math.max(...maten) + VOOR_DEUR_M] as const;
  const [l1, l2] = bereik(hoeken.map(([x, z]) => x * rx + z * rz));
  const [d1, d2] = bereik(hoeken.map(([x, z]) => z * rx - x * rz));
  const plek = (l: number, d: number): Punt2 => [l * rx - d * rz, l * rz + d * rx];
  const reeks = (van: number, tot: number) => {
    const aantal = Math.max(1, Math.ceil((tot - van) / DEURSTAP_M));
    return Array.from({ length: aantal }, (_, i) => van + ((i + 0.5) * (tot - van)) / aantal);
  };
  // In de trein is het zo krap dat een punt van de dwarslijn alleen maar de plaats inneemt van een punt waar je wel langs kunt.
  const opzij = inTrein ? [] : reeks(d1, d2).map((d) => plek((l1 + l2) / 2, d));
  const perVak = new Map<number, Punt2[]>();
  for (const punt of [...reeks(l1, l2).map((l) => plek(l, (d1 + d2) / 2)), ...opzij]) {
    const vak = sleutel(vakVan(punt[0]), vakVan(punt[1]));
    perVak.set(vak, [...(perVak.get(vak) ?? []), punt]);
  }
  const kruising = ({ vlak: [ax, az, , , bx, bz] }: Vloerdeel) => plek(((ax! + bx!) / 2) * rx + ((az! + bz!) / 2) * rz, (d1 + d2) / 2);
  return { perVak, kruising };
}

/** Het midden van een lange strook die met het spoor meebuigt: de hoeken van de ene kant, en dan die van de andere kant terug. */
function middenVanStrook({ vlak }: Vloerdeel): Middenlijnen {
  const [hoeken, half] = [vlak.length / 2, vlak.length / 4];
  const midden = Array.from({ length: half }, (_, i): Punt2 => {
    const over = hoeken - 1 - i;
    return [(vlak[i * 2]! + vlak[over * 2]!) / 2, (vlak[i * 2 + 1]! + vlak[over * 2 + 1]!) / 2];
  });
  const perVak = new Map<number, Punt2[]>();
  midden.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = midden[i]!;
    const delen = Math.ceil(Math.hypot(bx - ax, bz - az) / DEURSTAP_M);
    for (let deel = 0; deel < delen; deel++) {
      const punt: Punt2 = [ax + ((bx - ax) * (deel + 0.5)) / delen, az + ((bz - az) * (deel + 0.5)) / delen];
      const vak = sleutel(vakVan(punt[0]), vakVan(punt[1]));
      perVak.set(vak, [...(perVak.get(vak) ?? []), punt]);
    }
  });
  const ver = ([x, z]: Punt2, bij: Punt2) => Math.hypot(x - bij[0], z - bij[1]);
  const punten = [...perVak.values()].flat();
  return {
    perVak,
    kruising: ({ vlak: [ax, az, , , bx, bz] }) => {
      const bij: Punt2 = [(ax! + bx!) / 2, (az! + bz!) / 2];
      return punten.reduce((een, twee) => (ver(twee, bij) < ver(een, bij) ? twee : een));
    },
  };
}

/** Een gang in de trein ligt in honderd vakken; de lijnen zelf hoeven we maar één keer te trekken. */
const bekendeLijnen = new WeakMap<Vloerdeel, Middenlijnen>();

/** Plekken op de middenlijnen van een deuropening en er recht voor. Zo vinden we ook een poortje waar geen rasterpunt in past. */
export function middenlijnen(deel: Vloerdeel, { ix, iz }: Cel<unknown>, kruis: readonly Vloerdeel[] = []): Punt2[] {
  const { perVak, kruising } = bekendeLijnen.get(deel) ?? (deel.vlak.length > 8 ? middenVanStrook : zoekMiddenlijnen)(deel);
  if (!bekendeLijnen.has(deel)) bekendeLijnen.set(deel, { perVak, kruising });
  const ver = ([x, z]: Punt2) => Math.hypot(x / VAK_M - ix - 0.5, z / VAK_M - iz - 0.5);
  // Waar het midden van een deurtje dit midden kruist, kun je de hoek om.
  const kruisingen = kruis.map(kruising).filter(([x, z]) => vakVan(x) === ix && vakVan(z) === iz);
  return [...kruisingen, ...[...(perVak.get(sleutel(ix, iz)) ?? [])].sort((a, b) => ver(a) - ver(b))];
}
