import type { Metselaar } from '../markt/vorm/metselaar';
import { kroonlijst, profiel } from '../markt/vorm/profiel';
import { tegenDeKlok } from '../markt/vorm/sieraad';
import type { Punt2 } from '../markt/vorm/typen';
import { blok, boog, opMuur, opPlek, plaat, rechthoek, wand } from '../markt/vorm/vormen';
import { mansarde, schuin } from './dak';
import { DEURHOUT, DUISTER, GRANIET, HALLICHT, IJZER, LEI, PLATDAK, STEEN, ZANDSTEEN } from './kleuren';
import { EINDSTUK, OVERKAPPING, PAVILJOEN, PAVILJOENTOP, PERRONDEUR, PORTAAL, VLEUGEL } from './maten';
import { gatVan, omlijst, type Venster } from './raam';
import { bouwPaviljoentop, bouwWapen } from './top';
import { balustrade, halfzuil, hoekblokken, obelisk, speklagen } from './versiering';

const VLOER = 5.2;
const [ONDER, BOVEN] = [{ y: 1.35, breed: 1.5, hoog: 2.9, rond: true }, { y: 6.35, breed: 1.4, hoog: 2.4, kop: 'lijst' }] as const;
const SPEK = [1.9, 2.7, 3.5, 7, 7.8, 8.6];

/** Muur met ramen, plint, lijsten en banden, vanaf het midden gerekend. */
function gevel(m: Metselaar, breed: number, goot: number, vensters: readonly Venster[], fijn: boolean) {
  const half = breed / 2;
  wand(m, rechthoek(0, 0, breed, goot), vensters.map(gatVan), STEEN);
  for (const raam of vensters) omlijst(m, raam, fijn);
  opMuur(m, [-half, 0, 0], [half, 0.95, 0.14], GRANIET);
  profiel(m, kroonlijst(VLOER, 0.4, 0.3), -half, half, ZANDSTEEN);
  profiel(m, kroonlijst(goot - 0.6, 0.6, 0.48), -half, half, ZANDSTEEN);
  if (!fijn) return;
  speklagen(m, -half, half, SPEK, vensters);
  for (const kant of [-1, 1]) hoekblokken(m, kant * half, kant, 0.95, goot - 0.6);
}

/** Klein raam op het schuine dak. */
function dakkapel(m: Metselaar, x: number, y: number, z: number) {
  m.in(opPlek(x, y, z), () => {
    blok(m, [-0.6, 0, -1.6], [0.6, 1.3, 0], ZANDSTEEN);
    plaat(m, [[-0.78, 1.3], [0.78, 1.3], [0, 1.9]], -1.8, 0.1, LEI);
    plaat(m, boog(0, 0.25, 0.7, 0.9, false, 4), 0, 0.03, DUISTER);
  });
}

type Vleugelmaat = typeof VLEUGEL;

/** Voorgevel, zijgevel en dak van een vleugel van twee lagen; `buiten` is de vrije kant. */
function vleugel(m: Metselaar, maat: Vleugelmaat, vensters: readonly Venster[], buiten: number, fijn: boolean) {
  const { van, tot, voor, achter, goot, knik, top } = maat;
  const [breed, midden, diep] = [tot - van, (van + tot) / 2, voor - achter];
  m.in(opPlek(midden, 0, voor), () => gevel(m, breed, goot, vensters.map((raam) => ({ ...raam, x: raam.x - midden })), fijn));
  const zij = [-5.6, -2.2, 1.2].map((x): Venster => ({ x: -buiten * x, ...BOVEN }));
  m.in(opPlek(buiten > 0 ? tot : van, 0, (voor + achter) / 2, buiten * 90), () => gevel(m, diep, goot, zij, fijn));
  mansarde(m, [van, tot, achter, voor, goot], { knik, top }, LEI, PLATDAK);
}

export function bouwPaviljoen(m: Metselaar, fijn: boolean) {
  const { voor, goot, van, tot, achter } = PAVILJOEN;
  const { x: as } = PAVILJOENTOP;
  const gewoon = [-22.4, -14.8, -12].flatMap((x): Venster[] => [{ x, ...ONDER }, { x, ...BOVEN }]);
  const groot: Venster = { x: as, y: 6.3, breed: 1.7, hoog: 2.1 };
  vleugel(m, PAVILJOEN, [...gewoon, { x: as, ...ONDER, breed: 1.8 }, groot], -1, fijn);
  m.in(opPlek((van + tot) / 2, 0, achter, 180), () => wand(m, rechthoek(0, 0, tot - van, goot), [], STEEN));
  m.in(opPlek(0, 0, voor), () => {
    for (const kant of [-1, 1]) halfzuil(m, as + kant * 1.45, VLOER + 0.4, goot - 0.6, true, fijn);
    if (fijn) bouwWapen(m, as, 8.55);
  });
  m.in(opPlek(as, 0, voor), () => bouwPaviljoentop(m, goot, fijn));
  for (const x of [-22.4, -14.8, -12]) dakkapel(m, x, goot + 0.2, voor - 0.5);
  bouwPortaal(m, fijn);
}

/** Laag portaal met een rondboogdeur aan de kant van het plein en een balkon erop. */
function bouwPortaal(m: Metselaar, fijn: boolean) {
  const { omtrek, goot } = PORTAAL;
  omtrek.forEach(([ax, az], i) => {
    const [bx, bz] = omtrek[(i + 1) % omtrek.length]!;
    const lang = Math.hypot(bx - ax, bz - az);
    // De omtrek loopt met de klok mee, gezien van boven: buiten ligt links.
    m.in(opPlek((ax + bx) / 2, 0, (az + bz) / 2, (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI), () => {
      const deur: Venster[] = lang > 5 ? [{ x: 0, y: 0.1, breed: 2, hoog: 3.4, rond: true }] : [];
      wand(m, rechthoek(0, 0, lang, goot), deur.map((raam) => ({ ...gatVan(raam), vulling: DEURHOUT })), STEEN);
      for (const raam of deur) omlijst(m, raam, fijn);
      for (const kant of [-1, 1]) if (lang > 5) opMuur(m, [kant * 1.98 - 0.77, 0, 0], [kant * 1.98 + 0.77, 0.95, 0.14], GRANIET);
      if (lang <= 5) opMuur(m, [-lang / 2, 0, 0], [lang / 2, 0.95, 0.14], GRANIET);
      profiel(m, kroonlijst(goot - 0.45, 0.45, 0.3), -lang / 2 - 0.1, lang / 2 + 0.1, ZANDSTEEN);
      if (fijn && lang > 3) speklagen(m, -lang / 2, lang / 2, [1.2, 2, 2.8], deur);
    });
  });
  m.vlak(omtrek.map(([x, z]) => [x, goot, z] as const).reverse(), PLATDAK);
  balustrade(m, [omtrek[6]!, ...omtrek.slice(0, 3)].map(([x, z]): Punt2 => [x + 0.05, z - 0.15]), goot, fijn);
}

export function bouwVleugel(m: Metselaar, fijn: boolean) {
  const { voor, goot, van, tot, achter } = VLEUGEL;
  const ramen = [11.5, 14.4, 17.3, 20.2, 23].flatMap((x): Venster[] => [{ x, ...ONDER }, { x, ...BOVEN }]);
  vleugel(m, VLEUGEL, ramen, 1, fijn);
  for (const x of [12.9, 17.3, 21.7]) dakkapel(m, x, goot + 0.2, voor - 0.5);
  m.in(opPlek((van + tot) / 2, 0, achter, 180), () => {
    const [half, { breed, hoog }] = [(tot - van) / 2, PERRONDEUR];
    const x = (van + tot) / 2 - PERRONDEUR.x;
    const deur: Punt2[] = [[x - breed / 2, 0], [x - breed / 2, hoog], [x + breed / 2, hoog], [x + breed / 2, 0]];
    wand(m, [[-half, 0], ...deur, [half, 0], [half, goot], [-half, goot]], [], STEEN);
  });
  bouwEindstuk(m, fijn);
}

/** Het eindstuk staat iets naar voren en heeft een eigen top. */
function bouwEindstuk(m: Metselaar, fijn: boolean) {
  const { van, tot, voor } = EINDSTUK;
  const [half, goot] = [(tot - van) / 2, VLEUGEL.goot];
  m.in(opPlek((van + tot) / 2, 0, voor), () => {
    gevel(m, half * 2, goot, [{ x: 0, ...ONDER, breed: 1.9 }, { x: 0, ...BOVEN, breed: 1.9, kop: 'fronton' }], fijn);
    for (const kant of [-1, 1]) {
      m.in(opPlek(kant * half, 0, -0.25, kant * 90), () => plaat(m, rechthoek(0, 0, 0.5, goot), 0, 0, STEEN));
      obelisk(m, kant * (half - 0.25), goot, -0.2, 1.5, fijn);
    }
    plaat(m, [[-1.7, goot], [1.7, goot], [1.7, goot + 1.7], [-1.7, goot + 1.7]], -2.4, 0.05, STEEN, true);
    profiel(m, kroonlijst(goot + 1.6, 0.3, 0.26), -1.85, 1.85, ZANDSTEEN, 0.05);
    plaat(m, [[-1.8, goot + 1.9], [1.8, goot + 1.9], [0, goot + 3.1]], -0.5, 0.08, ZANDSTEEN, true);
    plaat(m, tegenDeKlok(boog(0, goot + 0.35, 0.9, 1.1, false, 5)), 0.05, 0.08, DUISTER);
    schuin(m, [[-1.75, 1.75, -4.5, -0.5, goot + 1.7], [-0.05, 0.05, -4, -0.5, goot + 2.9]], LEI);
  });
}

/** Lange wand van de overkapping: ijzeren stijlen met glas ertussen op een stenen voet. */
function glaswand(m: Metselaar, half: number, goot: number, fijn: boolean) {
  const vakken = Array.from({ length: 14 }, (_, i) => (i - 6.5) * ((half * 2) / 14));
  wand(m, rechthoek(0, 0, half * 2, goot), vakken.map((x) => ({ ...gatVan({ x, y: 1.3, breed: 3.2, hoog: 3.3 }), dag: IJZER })), STEEN);
  opMuur(m, [-half, 1.1, 0], [half, 1.3, 0.12], ZANDSTEEN);
  profiel(m, kroonlijst(goot - 0.45, 0.45, 0.35), -half, half, ZANDSTEEN);
  if (fijn) for (const x of vakken) blok(m, [x - 2.12, 1.3, 0], [x - 1.94, goot - 0.45, 0.14], IJZER);
}

/** De lange lage overkapping, met licht in de nok. */
export function bouwOverkapping(m: Metselaar, fijn: boolean) {
  const { van, tot, voor, achter, goot, nok } = OVERKAPPING;
  const [midden, half] = [(voor + achter) / 2, (tot - van) / 2];
  m.in(opPlek((van + tot) / 2, 0, voor), () => glaswand(m, half, goot, fijn));
  m.in(opPlek((van + tot) / 2, 0, achter, 180), () => glaswand(m, half, goot, fijn));
  const dak = (z0: number, y0: number, z1: number, y1: number, verf = PLATDAK) => {
    m.vlak([[van, y0, z0], [tot, y0, z0], [tot, y1, z1], [van, y1, z1]], verf);
  };
  const [knikY, knikZ] = [nok - 0.55, 1.4];
  dak(voor + 0.2, goot, midden + knikZ, knikY);
  dak(midden + knikZ, knikY, midden, nok, HALLICHT);
  m.vlak([[tot, goot, achter], [van, goot, achter], [van, nok, midden], [tot, nok, midden]], PLATDAK);
  m.in(opPlek(tot, 0, midden, 90), () => {
    const breed = (voor - achter) / 2;
    plaat(m, [[-breed, 0], [breed, 0], [breed, goot], [0, nok], [-breed, goot]], 0, 0, STEEN);
  });
}
