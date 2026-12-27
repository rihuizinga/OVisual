import type { Coordinaat } from '@/services/ov/types';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import type { Gronddeel, Vloerzone } from '../typen';
import { ligtOp } from './zoekGrond';

type LatLng = readonly [lat: number, lng: number];

/**
 * De bestrating rond station Delft, bekeken op de luchtfoto's van 2022 tot en met 2025. De kaart kent de vorm van elk stuk, maar
 * niet dat het plein voor de gemeente gestreept is, dat er groenblauwe tegels tegen de gevel liggen of hoe licht de busbaan is.
 */
const STUKKEN: readonly { bij: LatLng; vloer: Partial<Pick<Gronddeel, 'soort' | 'kleur'>> }[] = [
  { bij: [52.007108, 4.35681], vloer: { soort: 'glastegel', kleur: [0.078, 0.134, 0.138] } },
  { bij: [52.006991, 4.357045], vloer: { kleur: [0.215, 0.211, 0.2] } },
  { bij: [52.007243, 4.355791], vloer: { soort: 'fietspad' } },
];

/** Het gestreepte plein, in twee bolle vormen aan weerszijden van het lage muurtje. */
const PLEIN: readonly (readonly LatLng[])[] = [
  [
    [52.007308, 4.355718], [52.007308, 4.355859], [52.007212, 4.355859], [52.007027, 4.355718],
  ],
  [
    [52.007212, 4.355859], [52.007212, 4.355894], [52.007073, 4.356018], [52.006908, 4.356158], [52.006886, 4.356171],
    [52.006713, 4.355798], [52.006713, 4.355718], [52.007027, 4.355718],
  ],
];
/** Deze stukken stoep lopen verder door dan het plein. */
const ONDER_PLEIN: readonly LatLng[] = [[52.006920, 4.355922], [52.006821, 4.355980]];
/** De banen lopen langs de gevel: van noordnoordwest naar zuidzuidoost. */
const LANGS_GEVEL = [-0.454, -0.891] as const;

const RODE_KLINKER = [0.158, 0.094, 0.077] as const;
/** Smalle strook tegels binnen deze afstand van het plein: natuursteen met groeven voor wie met een stok loopt. */
const [SMAL_M, MIDDEN, STRAAL_M]: [number, LatLng, number] = [0.8, [52.007, 4.35652], 75];

const lengteVan = ([a, b]: readonly [Punt, Punt]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** De langste zijde van een vorm. */
function langsteZijde(ring: readonly Punt[]): readonly [Punt, Punt] {
  return ring.map((punt, i) => [punt, ring[(i + 1) % ring.length]!] as const).reduce((a, b) => (lengteVan(b) > lengteVan(a) ? b : a));
}

/** Een lange strook van minder dan een halve meter breed krijgt groeven in de lengte. */
function strook(deel: Gronddeel): Gronddeel {
  const zijde = langsteZijde(deel.ringen[0]!);
  const [lengte, [a, b]] = [lengteVan(zijde), zijde];
  const langs = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte] as const;
  return { ...deel, soort: 'geleidelijn', richting: [langs[1], -langs[0]] };
}

function isStrook({ soort, ringen: [ring] }: Gronddeel, [mx, mz]: Punt): boolean {
  if (soort !== 'stoeptegel' || !ring || lengteVan(langsteZijde(ring)) < 4) return false;
  return Math.abs(oppervlak(ring)) / lengteVan(langsteZijde(ring)) < SMAL_M && Math.hypot(ring[0]![0] - mx, ring[0]![1] - mz) < STRAAL_M;
}

/** Geeft de stukken rond station Delft hun echte bestrating. Ergens anders verandert er niets. */
export function kleurStationsbuurt(delen: readonly Gronddeel[], station: Coordinaat): Gronddeel[] {
  const naar = maakProjectie(station);
  const midden = naar(MIDDEN);
  const zones = PLEIN.map((vlak): Vloerzone => ({ vlak: vlak.map(naar), soort: 'baanklinker', richting: LANGS_GEVEL }));
  const stukken = STUKKEN.map(({ bij, vloer }) => ({ punt: naar(bij), vloer }));
  const onder = ONDER_PLEIN.map(naar);
  return delen.map((deel) => {
    if (deel.peil === 'water' || deel.peil === 'voet') return deel;
    if (isStrook(deel, midden)) return strook(deel);
    const bekend = stukken.find(({ punt }) => ligtOp(punt, deel.ringen));
    if (bekend) return { ...deel, ...bekend.vloer };
    return onder.some((punt) => ligtOp(punt, deel.ringen)) ? { ...deel, zones, kleur: RODE_KLINKER } : deel;
  });
}
