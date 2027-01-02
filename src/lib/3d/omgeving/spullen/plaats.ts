import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../spoor/wereld';
import type { Punt } from '../../spoor/spoorpad';
import { voltooi, type Werk } from '../../navigatie/werk';
import { isHard } from '../../materiaal/soorten';
import { hoogteVan, type Gronddeel, type Inleg } from '../straat/typen';
import type { Zoeker } from '../straat/kaart/zoekGrond';
import type { Buurtsoort } from './stationsbuurt/plekken';
import { naasteRand } from './naasteRand';
import type { Buitenspullen, Spulsoort } from './typen';

/** Iets dat rechtop staat. De voorkant kijkt naar `hoek`: 0 is noord, met de klok mee, in radialen. */
export interface Ding {
  soort: Exclude<Spulsoort, 'kolk' | 'putdeksel'> | 'pleinlantaarn' | 'brugfiets' | Buurtsoort;
  x: number;
  y: number;
  z: number;
  hoek: number;
  /** Staat hij in de bestrating? Een boom in het gras wordt groter. */
  hard: boolean;
  /** Pas geplant, dus nog klein en slank. */
  jong?: true;
}

/** Zo dicht op elkaar passen ze niet; de kaart zet soms een punt per beugel en ons rek heeft er zeven. */
const MINSTENS: Partial<Record<Spulsoort, number>> = { fietsenrek: 3.6, bank: 2.2, boom: 1.5, container: 1.5 };
const RAND_M = 12;
/** Zo ver voorbij de rand kijken we wat daar ligt. */
const VOORBIJ_M = 0.8;

/** Hier kun je staan: geen water, geen gebouw en niet buiten de kaart. */
export const isBegaanbaar = (deel: Gronddeel | null): deel is Gronddeel => !!deel && deel.peil !== 'water' && deel.peil !== 'voet';

/**
 * De kaart weet niet hoe iets gedraaid staat. Een bank of lantaarn staat langs een rand en kijkt naar de rijbaan;
 * een bank ook naar het water. Ligt die er niet, dan kijkt hij van de rand af.
 */
function kijkrichting(soort: Spulsoort, [x, z]: Punt, deel: Gronddeel, zoek: Zoeker): number {
  const rand = deel.ringen.flatMap((ring) => naasteRand([x, z], ring, RAND_M) ?? []).sort((a, b) => a.afstand - b.afstand)[0];
  if (!rand) return 0;
  const { langs: [lx, lz], plek: [rx, rz] } = rand;
  const kant = (rx - x) * -lz + (rz - z) * lx >= 0 ? 1 : -1;
  const [nx, nz] = [-lz * kant, lx * kant];
  const buur = zoek([rx + nx * VOORBIJ_M, rz + nz * VOORBIJ_M]);
  const naarRand = buur?.peil === 'laag' || (buur?.peil === 'water' && soort !== 'lantaarn') ? 1 : -1;
  return Math.atan2(nx * naarRand, -nz * naarRand);
}

/** Plekken van de kaart in meters rond het midden. */
function inMeters(spullen: Buitenspullen, midden: Coordinaat): [Spulsoort, Punt][] {
  const naar = maakProjectie(midden);
  return Object.entries(spullen).flatMap(([soort, plekken]) =>
    plekken.map(([lat, lng]): [Spulsoort, Punt] => [soort as Spulsoort, naar([lat, lng])]));
}

/** Na zoveel plekken mag het volgende beeld. */
const HAP = 40;
/** Groter dan elke afstand in `MINSTENS`, dus wie te dichtbij staat zit in dit vak of in een vak ernaast. */
const VAK_M = 4;

/** Onthoudt per soort en per vak wat er al staat: een wijk heeft duizenden bomen, en die vergelijken we niet allemaal met elkaar. */
function maakBezet() {
  const vakken = new Map<string, Punt[]>();
  const sleutel = (soort: string, i: number, j: number) => `${soort}/${i}/${j}`;
  const vak = (maat: number) => Math.floor(maat / VAK_M);
  return {
    zet: (soort: string, plek: Punt) => {
      const naam = sleutel(soort, vak(plek[0]), vak(plek[1]));
      const lijst = vakken.get(naam);
      if (lijst) lijst.push(plek);
      else vakken.set(naam, [plek]);
    },
    binnen(soort: string, [x, z]: Punt, ruimte: number): boolean {
      for (let i = vak(x) - 1; i <= vak(x) + 1; i++) {
        for (let j = vak(z) - 1; j <= vak(z) + 1; j++) {
          if (vakken.get(sleutel(soort, i, j))?.some((plek) => Math.hypot(plek[0] - x, plek[1] - z) < ruimte)) return true;
        }
      }
      return false;
    },
  };
}

type Zetten = [
  spullen: Buitenspullen, midden: Coordinaat, zoek: Zoeker,
  vrij: (plek: Punt, soort: Spulsoort) => boolean, isJong?: (plek: Punt) => boolean,
];

/** Wat rechtop staat. In water, onder een gebouw en waar `vrij` nee zegt komt niets. */
export const zetNeer = (...alles: Zetten): Ding[] => voltooi(werkNeerzetten(...alles));

/** Hetzelfde in kleine hapjes, voor onderweg. */
export function* werkNeerzetten(...[spullen, midden, zoek, vrij, isJong]: Zetten): Werk<Ding[]> {
  const dingen: Ding[] = [];
  const bezet = maakBezet();
  for (const [nummer, [soort, plek]] of inMeters(spullen, midden).entries()) {
    if (nummer % HAP === HAP - 1) yield;
    if (soort === 'kolk' || soort === 'putdeksel' || !vrij(plek, soort)) continue;
    const deel = zoek(plek);
    if (!isBegaanbaar(deel)) continue;
    const [x, z] = plek;
    const ruimte = MINSTENS[soort];
    if (ruimte && bezet.binnen(soort, plek, ruimte)) continue;
    if (ruimte) bezet.zet(soort, plek);
    const y = hoogteVan(deel);
    // Op een bekend plein staan de klassieke lantaarns met drie armen.
    const model = soort === 'lantaarn' && deel.kleur ? 'pleinlantaarn' : soort;
    const jong = isJong?.(plek) && { jong: true as const };
    dingen.push({ soort: model, x, y, z, hoek: kijkrichting(soort, plek, deel, zoek), hard: isHard(deel.soort), ...jong });
  }
  return dingen;
}

/** Wat plat in de straat ligt; elke boom in de bestrating krijgt een boomspiegel. */
export function naarInleg(spullen: Buitenspullen, midden: Coordinaat): Inleg[] {
  return inMeters(spullen, midden).flatMap(([soort, plek]): Inleg[] => {
    if (soort === 'boom') return [{ soort: 'boomspiegel', plek }];
    return soort === 'kolk' || soort === 'putdeksel' ? [{ soort, plek }] : [];
  });
}

/** Waar het water begint, gezien vanaf een plek: de richting erheen en de afstand. `null` als er binnen `tot` meter geen water is. */
export function zoekOever([x, z]: Punt, zoek: Zoeker, tot: number): readonly [nx: number, nz: number, afstand: number] | null {
  const [rand] = zoek.waterBij([x, z], tot).flatMap(({ ringen }) => ringen.flatMap((ring) => naasteRand([x, z], ring, tot) ?? []))
    .sort((a, b) => a.afstand - b.afstand);
  if (!rand || rand.afstand < 0.05) return null;
  return [(rand.plek[0] - x) / rand.afstand, (rand.plek[1] - z) / rand.afstand, rand.afstand];
}
