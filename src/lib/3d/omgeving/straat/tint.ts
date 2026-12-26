import { VLOERKLEUR, type Vloersteen } from '../../materiaal/soorten';
import type { Punt } from '../../spoor/spoorpad';
import { fotoproef, type Fotobeeld } from '../fotobeeld';
import { middelsteKleur } from '../pand/uiterlijk/dakkleur';
import { toeval } from '../pand/uiterlijk/toeval';
import { klem } from '@/lib/rekenen/getal';
import type { Gronddeel } from './typen';
import { oppervlak } from '@/lib/wegen/grenzen';

/** Vermenigvuldiging van de gewone kleur, in lineair licht. */
export type Tint = readonly [number, number, number];

const PROEVEN = 40;
/** Hoeveel we van de foto overnemen: hij is valer dan het echte materiaal en heeft een waas. */
const DEEL_KLEUR = 0.8;
/** Asfalt is grijs; de bruine zweem ervan op de foto is stof en laag licht. */
const DEEL_KLEUR_ASFALT = 0.2;
const DEEL_LICHT = 0.6;
const [MIN_LICHT, MAX_LICHT] = [0.68, 1.4];
/** Donkerder dan dit deel van de buren ligt het op de foto in de schaduw: die is blauw en zegt niets over de steen. */
const [SCHADUW, ZON] = [0.35, 0.75];
/** Veel lichter dan de buren? Dan staat er op de foto iets overheen, zoals een marktkraam of een parasol. */
const [FEL, KRAAM] = [1.5, 2.2];

/** Groener dan dit is geen steen maar een boomkroon die over de straat hangt: groen ten opzichte van rood en blauw samen. */
const [GRIJS, GROEN] = [1.04, 1.14];
const BEGROEID: ReadonlySet<Vloersteen> = new Set(['gras', 'beplanting']);

const lineair = (waarde: number) => ((waarde / 255 + 0.055) / 1.055) ** 2.4;
const licht = ([r, g, b]: Tint) => 0.3 * r + 0.59 * g + 0.11 * b;

/** Middelste kleur van de foto op een stuk grond; schaduw en geparkeerde auto's tellen nauwelijks mee. */
function meet(foto: Fotobeeld, vlakken: readonly [Punt, Punt, Punt][]): Tint | null {
  const maten = vlakken.map((vlak) => Math.abs(oppervlak(vlak)));
  const totaal = maten.reduce((som, maat) => som + maat, 0);
  const kleuren: [number, number, number][] = [];
  vlakken.forEach(([a, b, c], i) => {
    const aantal = Math.round((PROEVEN * maten[i]!) / totaal + toeval('n', i) * 0.8 - 0.4);
    for (let n = 0; n < aantal; n++) {
      let [u, v] = [toeval('u', i * 97 + n), toeval('v', i * 97 + n)];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      const kleur = fotoproef(foto, a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v);
      if (kleur) kleuren.push(kleur);
    }
  });
  const midden = middelsteKleur(kleuren);
  return midden && [lineair(midden[0]), lineair(midden[1]), lineair(midden[2])];
}

/** Hoe een soort er in deze buurt uitziet. */
export interface Buurtkleur {
  /** Middelste lichtheid: een foto is overal lichter dan het materiaal, dus alleen het verschil met de buren telt. */
  licht: number;
  /** Middelste kleur van de stukken in de zon, bij een lichtheid van één. */
  kleur: Tint;
}

const groenheid = ([r, g, b]: Tint) => (2 * g) / (r + b);
const middelste = (rij: number[]) => rij.sort((a, b) => a - b)[Math.floor(rij.length / 2)]!;

function buurtkleuren(delen: readonly Tintdeel[], gemeten: readonly (Tint | null)[]): Map<Vloersteen, Buurtkleur> {
  const perSoort = new Map<Vloersteen, Tint[]>();
  gemeten.forEach((kleur, i) => {
    if (kleur && licht(kleur) > 0) perSoort.set(delen[i]!.soort, [...(perSoort.get(delen[i]!.soort) ?? []), kleur]);
  });
  return new Map([...perSoort].map(([soort, rij]) => {
    const gewoon = middelste(rij.map(licht));
    const zon = rij.filter((kleur) => licht(kleur) >= gewoon);
    const kanaal = (k: 0 | 1 | 2) => middelste(zon.map((kleur) => kleur[k] / licht(kleur)));
    return [soort, { licht: gewoon, kleur: [kanaal(0), kanaal(1), kanaal(2)] }];
  }));
}

/** Verhouding tussen de foto en de gewone kleur van een vloer. Ligt een straat in de schaduw, dan telt de kleur van zijn buren. */
export function tintBij(soort: Vloersteen, foto: Tint, buurt: Buurtkleur): Tint | null {
  const vloer = VLOERKLEUR[soort];
  if (!vloer) return null;
  const verhouding = licht(foto) / buurt.licht;
  const zeker = klem((verhouding - SCHADUW) / (ZON - SCHADUW), 0, 1) * klem((KRAAM - verhouding) / (KRAAM - FEL), 0, 1)
    * (BEGROEID.has(soort) ? 1 : klem((GROEN - groenheid(foto)) / (GROEN - GRIJS), 0, 1));
  const helder = 1 + (klem(verhouding ** DEEL_LICHT, MIN_LICHT, MAX_LICHT) - 1) * zeker;
  const deel = soort === 'asfalt' ? DEEL_KLEUR_ASFALT : DEEL_KLEUR;
  const kanaal = (k: 0 | 1 | 2) => {
    const eigen = (foto[k] / licht(foto)) * zeker + buurt.kleur[k] * (1 - zeker);
    return klem(helder * (1 + (eigen / (vloer[k] / licht(vloer)) - 1) * deel), 0.4, 1.95);
  };
  return [kanaal(0), kanaal(1), kanaal(2)];
}

type Tintdeel = Pick<Gronddeel, 'soort' | 'kleur'>;

/** Kennen we de kleur precies, dan is de luchtfoto niet nodig. */
function bekend({ soort, kleur }: Tintdeel): Tint | null {
  const vloer = VLOERKLEUR[soort];
  if (!vloer || !kleur) return null;
  const kanaal = (k: 0 | 1 | 2) => klem(kleur[k] / vloer[k], 0, 1.99);
  return [kanaal(0), kanaal(1), kanaal(2)];
}

/** Elk stuk straat krijgt de tint die het in de luchtfoto heeft, zoals verweerde klinkers of vers asfalt. */
export function zoekTinten(
  foto: Fotobeeld | null, delen: readonly Tintdeel[], vlakken: readonly (readonly [Punt, Punt, Punt][])[],
): (Tint | null)[] {
  if (!foto) return delen.map(bekend);
  const gemeten = vlakken.map((vlak) => meet(foto, vlak));
  const buurt = buurtkleuren(delen, gemeten);
  return gemeten.map((kleur, i) =>
    bekend(delen[i]!) ?? (kleur && licht(kleur) > 0 ? tintBij(delen[i]!.soort, kleur, buurt.get(delen[i]!.soort)!) : null));
}

/** Als bytes voor de grafische kaart, met 128 als ongewijzigd. */
export const verfVan = (tint: Tint | null): [number, number, number] =>
  tint ? [Math.round(tint[0] * 127.5), Math.round(tint[1] * 127.5), Math.round(tint[2] * 127.5)] : [128, 128, 128];
