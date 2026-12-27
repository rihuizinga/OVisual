import type { Punt } from '../../../spoor/spoorpad';
import type { Driehoek } from '../snijUit';
import { waaier } from '../snijUit';
import { maakStraathoogte, rasterRond, STRAATHOOGTE_DEEL, type Hoogteligging, type Raster } from './straathoogte';

/** Het water ten westen van station Delft ligt op 0,4 meter onder NAP: 2,4 meter onder het plein, en daar 0,4 onder de straat. */
const [WATER_LAAG, WESTEN_LAAG] = [-2.4, -2];

/** Geeft de grond zijn hoogte. */
export interface Golf {
  /** Hoogte van iets op `peil` (meters ten opzichte van de stoep). Water volgt de helling van de straat bijna niet. */
  hoogte: (punt: Punt, peil: number, water?: boolean) => number;
  /** Knipt driehoeken zo dat ze de helling precies volgen. */
  vouw: (vlakken: readonly Driehoek[]) => Driehoek[];
  /** Punten waar een rechte lijn van a naar b van helling verandert, met a en b erbij. */
  knik: (a: Punt, b: Punt) => Punt[];
  /** Het laagste punt van de grond, water inbegrepen. */
  laagste: number;
}

const VLAK: Golf = { hoogte: (_, peil) => peil, vouw: (vlakken) => [...vlakken], knik: (a, b) => [a, b], laagste: 0 };

/** Een stel evenwijdige lijnen: `op` geeft op elke lijn een heel getal, van 0 tot en met `aantal`. */
interface Lijnen {
  op: (p: Punt) => number;
  aantal: number;
}

/** Noord-zuid, oost-west en schuin. */
const lijnen = ({ x, z, stap, breed, diep }: Raster): Lijnen[] => [
  { op: (p) => (p[0] - x) / stap, aantal: breed },
  { op: (p) => (p[1] - z) / stap, aantal: diep },
  { op: (p) => (p[0] - x + p[1] - z) / stap, aantal: breed + diep },
];

/** De lijnen die tussen twee waarden liggen. */
function ertussen(waarden: readonly number[], aantal: number): number[] {
  const [eerste, laatste] = [Math.max(0, Math.floor(Math.min(...waarden)) + 1), Math.min(aantal, Math.ceil(Math.max(...waarden)) - 1)];
  return Array.from({ length: Math.max(0, laatste - eerste + 1) }, (_, i) => eerste + i);
}

const tussen = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Deelt een bolle vorm op de lijn `op = waarde`. */
function deel(vorm: readonly Punt[], op: (p: Punt) => number, waarde: number): [onder: Punt[], boven: Punt[]] {
  const [onder, boven]: [Punt[], Punt[]] = [[], []];
  vorm.forEach((p, i) => {
    const q = vorm[(i + 1) % vorm.length]!;
    const [kp, kq] = [op(p) - waarde, op(q) - waarde];
    if (kp <= 0) onder.push(p);
    if (kp >= 0) boven.push(p);
    if (kp * kq >= 0) return;
    const snede = tussen(p, q, kp / (kp - kq));
    onder.push(snede);
    boven.push(snede);
  });
  return [onder, boven];
}

function knipOp(vormen: readonly (readonly Punt[])[], { op, aantal }: Lijnen): (readonly Punt[])[] {
  return vormen.flatMap((vorm) => {
    const uit: (readonly Punt[])[] = [];
    let rest = vorm;
    for (const w of ertussen(vorm.map(op), aantal)) {
      const [onder, boven] = deel(rest, op, w);
      if (onder.length > 2) uit.push(onder);
      rest = boven;
    }
    return rest.length > 2 ? [...uit, rest] : uit;
  });
}

/** Zonder ligging, of zolang de hoogte uit staat, blijft alles plat en kost dit niets. */
export function maakGolf(ligging: Hoogteligging | undefined): Golf {
  const sterkte = ligging?.deel ?? STRAATHOOGTE_DEEL;
  if (!ligging || sterkte === 0) return VLAK;
  const [straat, soorten] = [maakStraathoogte(ligging.midden, sterkte), lijnen(rasterRond(ligging.midden))];
  return {
    laagste: WATER_LAAG,
    hoogte([x, z], peil, water = false) {
      const omlaag = straat(x, z);
      return water ? peil + (WATER_LAAG - peil) * Math.min(1, omlaag / WESTEN_LAAG) : peil + omlaag;
    },
    vouw: (vlakken) => vlakken.flatMap((vlak) =>
      soorten.reduce<(readonly Punt[])[]>(knipOp, [vlak]).flatMap((vorm) => waaier(vorm))),
    knik(a, b) {
      const delen = soorten.flatMap(({ op, aantal }) => {
        const [van, tot] = [op(a), op(b)];
        return ertussen([van, tot], aantal).map((w) => (w - van) / (tot - van));
      });
      return [a, ...delen.toSorted((p, q) => p - q).map((t) => tussen(a, b, t)), b];
    },
  };
}
