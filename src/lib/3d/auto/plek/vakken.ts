import type { Werk } from '../../navigatie/werk';
import type { Zoeker } from '../../omgeving/straat/kaart/zoekGrond';
import { ligtOp } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { hoeken, raken, type Rechthoek } from './rechthoek';

/** Een plek waar één auto past. */
export interface Vak extends Rechthoek {
  /** Achter elkaar langs de straat, of naast elkaar met de neus erin. */
  manier: 'langs' | 'haaks';
}

/** Zoveel ruimte krijgt een auto van voor naar achter, en opzij. */
const [LANG_M, BREED_M] = [5, 2.05];
const STAP = { langs: 5.9, haaks: 2.55 } as const;
/** Is een strook zo ondiep, dan staan auto's achter elkaar. Ondieper dan het minimum past er niets. */
const [HAAKS_VANAF_M, MINSTENS_M] = [3.9, 1.4];
/** Een auto mag zo ver over de rand van het vak steken; de kaart is ook niet op de centimeter. */
const OVER_M = 0.12;
const KORTSTE_RAND_M = 2.2;
const DIEPSTE_M = 5.4;

/** De zijden van een vak, de langste eerst; een bijna rechte rand telt als één zijde. */
function zijden(ring: readonly Punt[]) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { a, lang, langs: [(b[0] - a[0]) / lang, (b[1] - a[1]) / lang] as Punt };
  }).filter(({ lang }) => lang >= KORTSTE_RAND_M).sort((p, q) => q.lang - p.lang);
}

/** Hoe diep het vak is, gemeten vanaf het midden van een zijde. */
function diepte([x, z]: Punt, [nx, nz]: Punt, binnen: (plek: Punt) => boolean): number {
  let diep = 0;
  while (diep < DIEPSTE_M * 2 && binnen([x + nx * (diep + 0.2), z + nz * (diep + 0.2)])) diep += 0.2;
  return diep;
}

/** Zet auto's op een rij langs één zijde. */
function rij({ a, lang, langs }: ReturnType<typeof zijden>[number], kant: 1 | -1, binnen: (plek: Punt) => boolean): Vak[] {
  const naarBinnen: Punt = [-langs[1] * kant, langs[0] * kant];
  const op = (weg: number, diep: number): Punt =>
    [a[0] + langs[0] * weg + naarBinnen[0] * diep, a[1] + langs[1] * weg + naarBinnen[1] * diep];
  const diep = Math.max(...[0.3, 0.5, 0.7].map((deel) => diepte(op(lang * deel, 0), naarBinnen, binnen)));
  if (diep < MINSTENS_M) return [];
  const manier = diep >= HAAKS_VANAF_M ? 'haaks' : 'langs';
  const stap = Math.min(STAP[manier], Math.max(lang, manier === 'langs' ? LANG_M : BREED_M));
  const aantal = Math.max(1, Math.floor((lang + 0.2) / stap));
  const speling = (lang - aantal * stap) / 2;
  const uit = Math.min(diep, manier === 'haaks' ? DIEPSTE_M : BREED_M + 0.3) / 2;
  const maat = { halfLang: LANG_M / 2, halfBreed: BREED_M / 2, manier } as const;
  // In een oude straat is een vak smaller dan een auto; dan steekt hij een stukje uit.
  const krap = manier === 'haaks' ? { halfLang: Math.min(LANG_M, diep) / 2 } : { halfBreed: Math.min(BREED_M, diep) / 2 };
  return Array.from({ length: aantal }, (_, i): Vak => {
    const [x, z] = op(speling + (i + 0.5) * stap, uit);
    return { x, z, langs: manier === 'haaks' ? naarBinnen : langs, ...maat };
  }).filter((vak) => binnen([vak.x, vak.z]) && hoeken({ ...vak, ...krap }, -OVER_M).every((punt) => binnen(punt)));
}

/** Alle plekken in één parkeervlak van de kaart. */
export function vakkenIn(ringen: readonly (readonly Punt[])[]): Vak[] {
  const binnen = (plek: Punt) => ligtOp(plek, ringen);
  const vakken: Vak[] = [];
  for (const zijde of zijden(ringen[0]!)) {
    const { a, lang, langs: [lx, lz] } = zijde;
    const midden: Punt = [a[0] + (lx * lang) / 2 - lz * 0.1, a[1] + (lz * lang) / 2 + lx * 0.1];
    for (const vak of rij(zijde, binnen(midden) ? 1 : -1, binnen)) if (!vakken.some((ander) => raken(vak, ander))) vakken.push(vak);
  }
  return vakken;
}

const draaiOm = <T extends Rechthoek>(vak: T): T => ({ ...vak, langs: [-vak.langs[0], -vak.langs[1]] });

/** Langs de straat staat een auto in de rijrichting: de rijbaan ligt links van hem. Haaks staat hij met de neus van de rijbaan af. */
export function keerNaarStraat(vak: Vak, opRijbaan: Zoeker): Vak {
  const { x, z, langs: [lx, lz], halfLang, halfBreed, manier } = vak;
  const [nx, nz, half] = manier === 'langs' ? [lz, -lx, halfBreed] : [-lx, -lz, halfLang];
  const weg = (kant: 1 | -1) => [0.8, 1.6].some((ver) => opRijbaan([x + nx * kant * (half + ver), z + nz * kant * (half + ver)]) !== null);
  return !weg(1) && weg(-1) ? draaiOm(vak) : vak;
}

/** Alle plekken van alle vlakken samen; waar twee vlakken elkaar raken komt maar één auto. */
export function* werkVakken(vlakken: readonly (readonly (readonly Punt[])[])[], opRijbaan: Zoeker): Werk<Vak[]> {
  const uit: Vak[] = [];
  const perHok = new Map<string, Vak[]>();
  const hok = (x: number, z: number) => `${Math.floor(x / 8)}_${Math.floor(z / 8)}`;
  for (const ringen of vlakken) {
    for (const vak of vakkenIn(ringen)) {
      const buren = [-8, 0, 8].flatMap((dx) => [-8, 0, 8].flatMap((dz) => perHok.get(hok(vak.x + dx, vak.z + dz)) ?? []));
      if (buren.some((ander) => raken(vak, ander))) continue;
      const nieuw = keerNaarStraat(vak, opRijbaan);
      uit.push(nieuw);
      const sleutel = hok(vak.x, vak.z);
      perHok.set(sleutel, [...(perHok.get(sleutel) ?? []), nieuw]);
    }
    yield;
  }
  return uit;
}
