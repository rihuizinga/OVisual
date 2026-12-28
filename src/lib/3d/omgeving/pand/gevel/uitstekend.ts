import type { Bouwer } from '../bouwer';
import { RAAMMAAT } from '../muur/raammaat';
import type { Kleur, Pandstijl, Tegelvorm, Uitstek } from '../typen';
import type { Muurvlak, Pandvorm } from '../vlakken';
import { effen, maakWand, type Wand } from './wand';

const [VLOER_M, HEK_M, LUIFEL_M] = [0.18, 1, 0.16];
const BETON: Kleur = [176, 173, 165];
const WIT: Kleur = [214, 212, 204];
const DONKER: Kleur = [58, 62, 66];
/** Zo ver mag de muur van het Kadaster van de gemeten plek liggen. */
const NAAST_M = 1.6;
/** Zo scheef mag de muur staan: ongeveer 18 graden. */
const RECHT = 0.95;

interface Opzet {
  vorm: Pandvorm;
  gebouw: number;
  stijl: Pick<Pandstijl, 'raam' | 'zaad'>;
  stukken: readonly Uitstek[];
}

/** Midden van de rechthoek om alle muren. */
function middenVan(muren: readonly Muurvlak[]): [number, number] {
  const hoeken = muren.flatMap(({ nx, nz, afstand, van, tot }) =>
    [van, tot].map((t) => [t * nz + afstand * nx, -t * nx + afstand * nz] as const));
  const helft = (as: 0 | 1) => (Math.min(...hoeken.map((h) => h[as])) + Math.max(...hoeken.map((h) => h[as]))) / 2;
  return [helft(0), helft(1)];
}

/** De muur waar dit stuk aan vastzit, en hoe ver langs die muur het midden ligt. */
function zoekMuur(muren: readonly Muurvlak[], x: number, z: number, { kant: richting, hoog }: Uitstek) {
  const hoek = (richting * Math.PI) / 180;
  const passend = muren.flatMap((m) => {
    const mee = m.nx * Math.sin(hoek) + m.nz * Math.cos(hoek);
    const [ver, langs] = [Math.abs(x * m.nx + z * m.nz - m.afstand), x * m.nz - z * m.nx];
    if (Math.abs(mee) < RECHT || ver > NAAST_M || langs < m.van - 0.5 || langs > m.tot + 0.5 || m.onder > 1 || m.boven < hoog) return [];
    const kant: 1 | -1 = mee > 0 ? 1 : -1;
    return [{ m, kant, ver, langs: langs - m.van }];
  });
  return passend.sort((a, b) => a.ver - b.ver)[0];
}

/** Hoogte van deze muur op één plek erlangs. Een muurvlak kan uit een hoog en een laag deel bestaan, of een gat hebben. */
function hoogteBij({ plek, index }: Pick<Tegelvorm, 'plek' | 'index'>, vorm: Pandvorm, m: Muurvlak, langs: number): number {
  const nummer = vorm.muren.indexOf(m);
  let hoogste = 0;
  vorm.driehoeken.forEach((d, i) => {
    if (vorm.muur[i] !== nummer) return;
    const hoeken = [0, 1, 2].map((k) => {
      const p = index[d + k]! * 3;
      return [plek[p]! * m.nz - plek[p + 2]! * m.nx - m.van - langs, plek[p + 1]! - vorm.grond] as const;
    });
    hoeken.forEach(([a, ya], k) => {
      const [b, yb] = hoeken[(k + 1) % 3]!;
      if (a * b <= 0 && a !== b) hoogste = Math.max(hoogste, ya + (yb - ya) * (a / (a - b)));
    });
  });
  return hoogste;
}

/** Verdiepingen waar een balkon hangt. Dezelfde verdeling als de ramen, zodat elke vloer onder een rij ramen ligt. */
export function kiesVloeren(boven: number, raam: Pandstijl['raam'], hoog: number): number[] {
  const lagen = Math.max(1, Math.floor(boven / RAAMMAAT[raam].vak[1] + 0.35));
  const verdieping = boven / lagen;
  // Het vliegtuig meet iets tussen de vloer en de bovenkant van het hek.
  const hoogste = hoog ? Math.min(lagen - 1, Math.max(1, Math.round((hoog - HEK_M / 2) / verdieping))) : lagen - 1;
  return Array.from({ length: Math.max(0, hoogste) }, (_, i) => (i + 1) * verdieping);
}

/** Een vloer met een hek eromheen: 16 driehoeken. */
function zetVloer(wand: Wand, gebouw: number, zaad: number, [van, tot, diep, vloer]: readonly [number, number, number, number]) {
  wand.blok([van, vloer - VLOER_M, 0], [tot, vloer, diep], effen(gebouw, BETON, 'beton'), true);
  const dicht = zaad < 90;
  const verf = effen(gebouw, dicht || zaad < 170 ? WIT : DONKER, dicht ? 'stuc' : 'spijlen');
  const [voor, top] = [diep - 0.04, vloer + HEK_M];
  const breed = tot - van;
  wand.vlak([[van, vloer, voor], [tot, vloer, voor], [tot, top, voor], [van, top, voor]], [0, 0, 1], verf, breed, top);
  wand.vlak([[van, vloer, 0], [van, vloer, voor], [van, top, voor], [van, top, 0]], [-1, 0, 0], verf, breed, top);
  wand.vlak([[tot, vloer, 0], [tot, vloer, voor], [tot, top, voor], [tot, top, 0]], [1, 0, 0], verf, breed, top);
}

/** Zet de balkons, galerijen en luifels neer die op de kaart, de luchtfoto of in de hoogtemeting staan. */
export function zetUitstekend(bouwer: Bouwer, tegel: Pick<Tegelvorm, 'plek' | 'index'>, { vorm, gebouw, stijl, stukken }: Opzet) {
  if (stukken.length === 0) return;
  const [mx, mz] = middenVan(vorm.muren);
  for (const stuk of stukken) {
    const gevonden = zoekMuur(vorm.muren, mx + stuk.x, mz + stuk.z, stuk);
    if (!gevonden) continue;
    const { m, kant, langs } = gevonden;
    const wand = maakWand(bouwer, m, vorm, kant);
    const [van, tot] = [langs - stuk.breed / 2, langs + stuk.breed / 2];
    if (stuk.soort === 'luifel') {
      wand.blok([van, stuk.hoog - LUIFEL_M, 0], [tot, stuk.hoog, stuk.diep], effen(gebouw, WIT, 'stuc'), true);
      continue;
    }
    const dak = Math.min(...[0.1, 0.5, 0.9].map((deel) => hoogteBij(tegel, vorm, m, van + deel * stuk.breed)));
    const vloeren = kiesVloeren(m.boven, stijl.raam, stuk.hoog).filter((vloer) => vloer + HEK_M < dak);
    for (const vloer of vloeren) zetVloer(wand, gebouw, stijl.zaad, [van, tot, stuk.diep, vloer]);
  }
}
