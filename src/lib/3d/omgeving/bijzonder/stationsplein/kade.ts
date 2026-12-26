import { zijde } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import type { Zitplek } from '../../../wereld/typen';
import type { Gronddeel } from '../../straat/typen';
import { ligtOp } from '../../straat/kaart/zoekGrond';
import { legBalk, legVierhoek, legVlak, legZijkant, type Bak, type Plek } from './bak';

/**
 * De twee zitkades aan de gracht. Alle treden staan los op de kaart, van de straat naar het water op volgorde.
 * Plekken in meters vanaf de zuidoosthoek van het Huis van Delft: het begin van de kade, en de richting ervan.
 */
const BEGIN: Punt = [8.8, -63.5];
const LANGS: Punt = [-0.5276, -0.8495];
const WATERKANT: Punt = [0.8495, -0.5276];
const KADES = [{ van: 0.4, tot: 15.7, waterkant: 0 }, { van: 30.6, tot: 47, waterkant: -0.33 }] as const;
const DIEP: readonly [number, number] = [-3.3, 0];

/** Negen treden, samen 1,57 meter (AHN). Het water ligt nog een stuk lager. */
const TREDEN = 9;
const PAD_Y = -1.57;
/** Tot onder het water. */
const VOET_Y = -2.3;
const hoogteVan = (trede: number) => (PAD_Y * Math.min(trede, TREDEN)) / TREDEN;

/** Ligstoelen langs de kade, in meters vanaf de trap, en hoe ver van de waterkant ze staan. */
const LIGSTOELEN = [4.4, 6.8, 9.2, 11.6];
const ligstoelen = ({ begin, waterkant }: Kade): Punt[] => LIGSTOELEN.map((langs) => [begin + langs, waterkant - 2.02]);
/** Nummer van de brede zitranden in de rij treden: de bovenste en de onderste. Op de onderste staan de ligstoelen. */
const [BOVENRAND, ONDERRAND] = [2, 5];
/** Zo hoog ligt de zitting van een ligstoel boven die rand. */
const LIG_M = 0.095;

export interface Kade {
  /** Van hoog naar laag, met de hoogte erbij. */
  treden: { ringen: Punt[][]; y: number; steen: boolean }[];
  naar: (langs: number, dwars: number) => Punt;
  /** Plek langs de kade waar de trap begint. */
  begin: number;
  /** Hoe ver de muur aan het water van de lijn van de kade ligt. */
  waterkant: number;
}

/** Zoekt de treden op in de kaart. De straat tekent ze niet meer; daarom geven we ook die stukken terug. */
export function kiesKades(delen: readonly Gronddeel[], [hx, hz]: Punt): { kades: Kade[]; weg: Set<Gronddeel> } {
  const [ox, oz] = [BEGIN[0] + hx, BEGIN[1] + hz];
  const plek = ([x, z]: Punt): Punt => [(x - ox) * LANGS[0] + (z - oz) * LANGS[1], (x - ox) * WATERKANT[0] + (z - oz) * WATERKANT[1]];
  const naar = (l: number, d: number): Punt => [ox + l * LANGS[0] + d * WATERKANT[0], oz + l * LANGS[1] + d * WATERKANT[1]];
  const weg = new Set<Gronddeel>();
  const kades = KADES.flatMap(({ van, tot, waterkant }): Kade[] => {
    const treden = delen.flatMap((deel) => {
      const punten = deel.ringen[0]?.map(plek) ?? [];
      const past = punten.length > 0 && punten.every(([l, d]) => l > van && l < tot && d > DIEP[0] && d < DIEP[1]);
      return past ? [{ deel, begin: Math.min(...punten.map(([l]) => l)) }] : [];
    }).sort((a, b) => a.begin - b.begin);
    if (treden.length < TREDEN) return [];
    for (const { deel } of treden) weg.add(deel);
    const maak = ({ deel }: { deel: Gronddeel }, i: number) =>
      ({ ringen: deel.ringen, y: hoogteVan(i + 1), steen: i + 1 >= TREDEN });
    return [{ treden: treden.map(maak), naar, begin: treden[0]!.begin, waterkant }];
  });
  return { kades, weg };
}

/** De straat houdt op bij de bovenste trede: daar komt een staande kant, behalve aan het water. */
function legStraatkant(bak: Bak, treden: Kade['treden'], opWater: (plek: Punt) => boolean) {
  const keren = new Map<string, number>();
  const randen = treden.flatMap(({ ringen: [ring], y }) => ring!.map((a, i) => ({ a, b: ring![(i + 1) % ring!.length]!, ring: ring!, y })));
  for (const { a, b } of randen) keren.set(zijde(a, b), (keren.get(zijde(a, b)) ?? 0) + 1);
  for (const { a, b, ring, y } of randen) {
    const ver = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (keren.get(zijde(a, b)) !== 1 || ver < 0.05) continue;
    let [nx, nz] = [(b[1] - a[1]) / ver, -(b[0] - a[0]) / ver];
    const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (ligtOp([mx + nx * 0.02, mz + nz * 0.02], [ring])) [nx, nz] = [-nx, -nz];
    const buiten: Punt = [mx + nx * 0.1, mz + nz * 0.1];
    if (opWater(buiten) || treden.some(({ ringen }) => ligtOp(buiten, ringen))) continue;
    legVierhoek(bak, [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], 'beton', [-nx, 0, -nz], [0, ver]);
  }
}

/** Een houten ligstoel: zitting op de onderste zitrand, rug schuin tegen de rand erboven. Vorm en maat zijn geschat. */
function legLigstoel(bak: Bak, { naar, treden }: Kade, [langs, dwars]: Punt) {
  const zit = treden[ONDERRAND]!.y + LIG_M - 0.025;
  const plek = (l: number, d: number, y: number): Plek => {
    const [x, z] = naar(l, d);
    return [x, y, z];
  };
  for (let lat = 0; lat < 4; lat++) {
    const d = dwars + 0.12 + lat * 0.145;
    legBalk(bak, plek(langs - 0.85, d, zit), plek(langs + 0.85, d, zit), [0.12, 0.05], 'hout');
    const [rug, op] = [dwars + 0.03 - lat * 0.035, zit + 0.12 + lat * 0.14];
    legBalk(bak, plek(langs - 0.85, rug, op), plek(langs + 0.85, rug, op), [0.04, 0.12], 'hout');
  }
  for (const kant of [-0.7, 0.7]) {
    legBalk(bak, plek(langs + kant, dwars + 0.04, zit - 0.05), plek(langs + kant, dwars - 0.1, zit + 0.6), [0.05, 0.04], 'staal');
  }
}

/** Leuning langs de waterkant van de trap. */
function legLeuning(bak: Bak, { naar, begin }: Kade, dwars: number) {
  const [boven, onder] = [naar(begin, dwars), naar(begin + 2.6, dwars)];
  legBalk(bak, [boven[0], 0.9, boven[1]], [onder[0], PAD_Y + 0.9, onder[1]], [0.05, 0.05], 'staal');
  for (const [[x, z], van, tot] of [[boven, -0.1, 0.9], [onder, PAD_Y, PAD_Y + 0.9]] as const) {
    legBalk(bak, [x, van, z], [x, tot, z], [0.05, 0.05], 'staal');
  }
}

/** Plaatsen aan het water: één per ligstoel, en ertussen op de rand erboven. Je kijkt naar de gracht. */
export function kadezitjes(kades: readonly Kade[]): Zitplek[] {
  const hoek = Math.atan2(WATERKANT[0], -WATERKANT[1]);
  return kades.flatMap((kade, nummer) => {
    const y = (trede: number) => kade.treden[trede]!.y;
    const maak = (id: string, [langs, dwars]: Punt, hoogte: number, voeten: number): Zitplek => {
      const [x, z] = kade.naar(langs, dwars);
      return { id: `kade-${nummer}-${id}`, x, y: hoogte, z, hoek, zitvlak: { hoog: hoogte - voeten } };
    };
    return ligstoelen(kade).flatMap(([langs, dwars], i) => [
      maak(`stoel-${i}`, [langs, dwars + 0.3], y(ONDERRAND) + LIG_M, PAD_Y),
      maak(`rand-${i}`, [langs + 1.2, dwars - 0.44], y(BOVENRAND), y(ONDERRAND)),
    ]);
  });
}

export function legKade(bak: Bak, kade: Kade, opWater: (plek: Punt) => boolean) {
  for (const { ringen, y, steen } of kade.treden) {
    const soort = steen ? 'baksteen' : 'beton';
    legVlak(bak, ringen, soort, y);
    legZijkant(bak, ringen, soort, VOET_Y, y);
  }
  legStraatkant(bak, kade.treden, opWater);
  legLeuning(bak, kade, kade.waterkant - 0.2);
  for (const plek of ligstoelen(kade)) legLigstoel(bak, kade, plek);
}
