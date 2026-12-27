import type { Grond, Wegdeel } from '../../../wegen/grond';
import { maakGemengdToeval } from '../../../rekenen/toeval';
import type { Werk } from '../../navigatie/werk';
import { maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import type { maakProjectie } from '../../spoor/wereld';
import { ligtIn } from '../../spoor/wereld';
import type { Hindernis } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Geparkeerd } from '../typen';
import { afstandTot, hoeken, type Rechthoek } from './rechthoek';
import { werkVakken, type Vak } from './vakken';
import { kiesKleur, kiesSoort } from './wagenpark';

/** Zoveel van de vakken is bezet: een schatting voor een Nederlandse binnenstad. */
const BEZET = 0.8;
/** Zoveel elektrische auto's hangen aan een laadpaal. */
const LAADT = 0.6;
/** Zo recht en precies zet iemand zijn auto neer, in meters en radialen. */
const SLORDIG = { langs: 0.18, scheef: 0.022 } as const;
/** Een boom of paal binnen deze afstand laat geen auto toe. */
const VRIJ_M = 0.25;
/** Een smal vak is krapper dan een auto; hij mag iets uitsteken, maar niet verder dan dit over een fietspad of trambaan. */
const UITSTEEK_M = 0.25;
/** Zoveel ruimte houden bus en tram vanaf het midden van hun weg; een halve bus is 1,3 meter. */
export const ROUTE_M = 1.7;
/** De rijbaan ligt een stoeprand lager dan de stoep. */
export const RIJBAAN_Y = -0.08;

interface Opzet {
  kaart: Pick<Grond, 'wegdelen'>;
  naar: ReturnType<typeof maakProjectie>;
  /** Waar het station, de bussen of iets anders al staat. */
  bezet: readonly (readonly Punt[])[];
  /** De weg van bussen en trams: daar moeten ze langs kunnen. */
  routes?: readonly (readonly Punt[])[];
  /** Hoe hoog de stoep ergens ligt. */
  grond: (x: number, z: number) => number;
}

/** Een punt per meter langs elke route. */
export const punten = (routes: NonNullable<Opzet['routes']>): Punt[] => routes.flatMap((route) => route.slice(1).flatMap((b, i) => {
  const a = route[i]!;
  const aantal = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
  return Array.from({ length: aantal }, (_, k): Punt => [a[0] + ((b[0] - a[0]) * k) / aantal, a[1] + ((b[1] - a[1]) * k) / aantal]);
}));

/** Vast toeval per plek: een auto staat er na elk bezoek weer zo. */
const lootBij = ({ x, z }: Vak) => maakGemengdToeval(Math.round(x * 10) * 7919 + Math.round(z * 10) * 104729);

function zetAuto(vak: Vak, grond: Opzet['grond']): Geparkeerd | null {
  const loot = lootBij(vak);
  if (loot() > BEZET) return null;
  const soort = kiesSoort(loot());
  const kleur = kiesKleur(soort, loot());
  // Wie haaks staat, rijdt soms achteruit het vak in.
  const om = vak.manier === 'haaks' && loot() < 0.3 ? -1 : 1;
  const schuif = (loot() - 0.5) * 2 * SLORDIG.langs;
  const [lx, lz] = [vak.langs[0] * om, vak.langs[1] * om];
  const [x, z] = [vak.x + lx * schuif, vak.z + lz * schuif];
  const half = MATEN[soort].wielbasis / 2;
  const [voor, achter] = [grond(x + lx * half, z + lz * half), grond(x - lx * half, z - lz * half)];
  return {
    id: `auto-${Math.round(vak.x * 10)}-${Math.round(vak.z * 10)}`, soort, kleur, kenteken: Math.floor(loot() * 1e6),
    x, y: (voor + achter) / 2 + RIJBAAN_Y, z, hoek: Math.atan2(lx, -lz) + (loot() - 0.5) * 2 * SLORDIG.scheef,
    helling: Math.atan2(voor - achter, half * 2),
    ...(soort === 'elektrisch' && vak.manier === 'langs' && loot() < LAADT && { laadt: 1 as const }),
  };
}

/** De plek die een auto inneemt. */
export function voetVan({ x, z, hoek, soort }: Pick<Geparkeerd, 'x' | 'z' | 'hoek' | 'soort'>): Rechthoek {
  const { lang, breed } = MATEN[soort];
  return { x, z, langs: [Math.sin(hoek), -Math.cos(hoek)], halfLang: lang / 2, halfBreed: breed / 2 };
}

/** Waar je omheen moet lopen. */
export const hindernisVan = (auto: Geparkeerd): Hindernis =>
  ({ vlak: hoeken(voetVan(auto)), van: auto.y - 0.2, tot: auto.y + MATEN[auto.soort].hoog });

/** Alle geparkeerde auto's op een kaart, in hapjes. Alleen op straat: van een brug of viaduct weten we de hoogte niet. */
export function* werkGeparkeerd({ kaart, naar, bezet, routes = [], grond }: Opzet): Werk<Geparkeerd[]> {
  const ringen = ({ randen }: Wegdeel) => randen.map((rand) => rand.map(naar));
  const opStraat = kaart.wegdelen.filter(({ hoogte }) => hoogte === 0);
  const vlakken = opStraat.filter(({ functie }) => functie === 'parkeervlak').map(ringen);
  yield;
  const zoekerVan = (soort: RegExp) => maakZoeker(opStraat.filter(({ functie }) => soort.test(functie ?? ''))
    .map((deel) => ({ ringen: ringen(deel), soort: 'asfalt', peil: 'laag' }) as const));
  const opRijbaan = zoekerVan(/^(rijbaan|woonerf)/);
  yield;
  const verboden = zoekerVan(/^(fietspad|OV-baan)$/);
  yield;
  const vakken = yield* werkVakken(vlakken, opRijbaan);
  const magHier = (auto: Geparkeerd) => hoeken(voetVan(auto), -UITSTEEK_M).every((punt) => !verboden(punt));
  const vrij = (vak: Vak) => !bezet.some((ring) => [[vak.x, vak.z] as Punt, ...hoeken(vak)].some((punt) => ligtIn(punt, ring)));
  const langs = punten(routes);
  yield;
  const uit: Geparkeerd[] = [];
  for (const [i, vak] of vakken.entries()) {
    const auto = vrij(vak) ? zetAuto(vak, grond) : null;
    if (auto && magHier(auto)) uit.push(auto);
    if (i % 50 === 0) yield;
  }
  return zonderBotsing(uit, langs, ROUTE_M);
}

/** Laat weg wat tegen een boom, paal of fietsenrek aan zou staan, of dichter dan `vrij` bij een ander punt. */
export function zonderBotsing(autos: readonly Geparkeerd[], dingen: readonly Punt[], vrij = VRIJ_M): Geparkeerd[] {
  const vak = (waarde: number) => Math.floor(waarde / 6);
  const per = new Map<string, Punt[]>();
  for (const ding of dingen) {
    const sleutel = `${vak(ding[0])}_${vak(ding[1])}`;
    const hier = per.get(sleutel);
    if (hier) hier.push(ding);
    else per.set(sleutel, [ding]);
  }
  const om = [-1, 0, 1];
  return autos.filter((auto) => {
    const voet = voetVan(auto);
    const buren = om.flatMap((i) => om.flatMap((j) => per.get(`${vak(auto.x) + i}_${vak(auto.z) + j}`) ?? []));
    return !buren.some((ding) => afstandTot(voet, ding) < vrij);
  });
}
