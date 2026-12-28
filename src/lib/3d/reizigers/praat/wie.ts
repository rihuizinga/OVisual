import { maakPersoon, type Houding, type Leeftijd, type Nabij, type Omgeving, type Persoon, type Plek, type Spullen } from '@/lib/gesprek';
import type { Weer } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../navigatie';
import type { Pleksoort, Stationsplek } from '../../station/typen';
import type { Plaats } from '../../wereld/typen';
import type { Vertrektijd } from '../bezetting';
import { groepVan } from '../gang/gezelschap';
import type { Reiziger, Stadsleven } from '../typen';
import { treinVan } from './trein';

const LEEFTIJD: Record<Reiziger['uiterlijk']['lijf']['leeftijd'], Leeftijd> = {
  kind: 'kind', tiener: 'jong', volwassen: 'volwassen', oud: 'oud',
};

const metKind = ({ bijZich }: Reiziger) => bijZich === 'kinderwagen' || bijZich === 'buggy';

/** Zo iemand als je ziet: een koptelefoon, een stok of haast hoor je terug in het gesprek. */
export function persoonVan(r: Reiziger): Persoon {
  const { lijf: { leeftijd }, accessoires: { koptelefoon, stok } } = r.uiterlijk;
  if (r.dienst) return maakPersoon(r.wie, LEEFTIJD[leeftijd], { rol: r.dienst });
  const kenmerk = leeftijd === 'kind' ? 'metOuder' : r.bijZich === 'hond' ? 'hond' : metKind(r) ? 'metKind' : stok ? 'stok' : undefined;
  const { afstand, ...persoon } = maakPersoon(r.wie, LEEFTIJD[leeftijd], kenmerk && { kenmerk });
  const ziet = r.haast ? 'haast' : koptelefoon && r.gezelschap === null ? 'koptelefoon' : afstand === 'rust' ? 'rust' : undefined;
  return ziet && leeftijd !== 'kind' ? { ...persoon, afstand: ziet } : persoon;
}

const WERK: Record<NonNullable<Reiziger['dienst']>, string> = {
  conducteur: 'Conducteur', service: 'Medewerker NS', reisinfo: 'Reisinformatie', gemeente: 'Medewerker gemeente', markt: 'Verkoper',
  politie: 'Agent', fietsenmaker: 'Fietsenmaker', gids: 'Stadsgids',
};

export function naamVan({ dienst, reisdoel, bijZich, uiterlijk: { lijf, accessoires } }: Reiziger): string {
  if (dienst) return WERK[dienst];
  if (lijf.leeftijd === 'kind') return 'Kind';
  const wie = reisdoel === 'in de stad' ? 'Voorbijganger' : 'Reiziger';
  if (bijZich) return `${wie} met een ${bijZich}`;
  if (accessoires.stok) return `${wie} met een stok`;
  return accessoires.koffer ? `${wie} met een koffer` : wie;
}

/** Boven op iemands hoofd; wie zit, is een stuk lager. */
export function kruin({ houding: { x, y, z }, uiterlijk: { lijf }, zit }: Reiziger): Plaats {
  return { x, y: y + lijf.lengte - zit * lijf.lengte * 0.26, z };
}

/** Wie op een trap loopt of net gaat zitten, kun je even niet aanspreken; met de hele groep niet. */
export function kanPraten(r: Reiziger, navigatie: RustigeNavigatie): boolean {
  // Tijdens zijn ronde komt de conducteur zelf naar je toe.
  if (r.passagier) return !r.dienst || r.houding.scanner === undefined;
  // Wie achter een balie zit, helpt er één tegelijk.
  if (r.balie) return !r.balie.bezet;
  return groepVan(r).every(({ loper, zit, nog, rit, fase }) => {
    // In de trein: wie daar blijft, en wie is ingestapt als de trein rijdt.
    if (rit) return fase === 'is er' && (rit.wil === 'blijft' || rit.mee !== null);
    const soort = navigatie.vloerBij(loper.plek)?.soort;
    return !loper.lift && !loper.poort && (soort === 'hal' || soort === 'gang' || soort === 'perron' || soort === 'straat')
      && (zit === 0 || (zit === 1 && nog > 0));
  });
}

/** Hoe dichtbij iets moet zijn om het erover te hebben, in meters. */
const NABIJ: readonly [Nabij, Pleksoort, number][] = [
  ['roltrap', 'roltrap', 6], ['trap', 'trap', 6], ['bank', 'bank', 4], ['bord', 'vertrekbord', 5],
];

function nabij({ x, y, z }: Plaats, plekken: Nu['plekken']): Nabij[] {
  const isBij = (soort: Pleksoort, ver: number) =>
    plekken.some((plek) => plek.soort === soort && Math.abs(plek.y - y) < 1.5 && Math.hypot(plek.x - x, plek.z - z) < ver);
  return NABIJ.filter(([, soort, ver]) => isBij(soort, ver)).map(([naam]) => naam);
}

const houdingVan = ({ zit, fase, houding }: Reiziger): Houding => (zit > 0.5 || houding.zit ? 'zit' : fase === 'is er' ? 'staat' : 'loopt');

/** In een heuptas past niet waar mensen over vertellen. */
function spullenVan({ bijZich, uiterlijk: { accessoires: { koffer, tas, bril } } }: Reiziger): Spullen[] {
  const metTas = bijZich === 'boodschappentas' || bijZich === 'winkeltas' || (tas.soort !== 'geen' && tas.soort !== 'heuptas');
  return [
    ...(koffer ? ['koffer' as const] : []), ...(metTas ? ['tas' as const] : []),
    ...(bril === 'geen' ? [] : ['bril' as const]),
  ];
}

interface Nu {
  plekken: readonly Pick<Stationsplek, 'soort' | 'x' | 'y' | 'z'>[];
  station?: { code: string; naam: string };
  weer: Weer | null;
  vertrekken: readonly Vertrektijd[];
  moment: number;
  /** Wat er in een rijdende trein klopt voor een gesprek met de conducteur. */
  dienst?: () => Partial<Omgeving>;
  /** Wat je in de stad om je heen ziet. */
  stadBij?: Stadsleven['bij'];
}

function plekVan(r: Reiziger, navigatie: RustigeNavigatie): Plek {
  if (r.passagier || r.rit) return 'trein';
  if (r.reisdoel === 'in de stad') return 'stad';
  const soort = navigatie.vloerBij(r.loper.plek)?.soort;
  return soort === 'perron' ? 'perron' : soort === 'straat' ? 'buiten' : 'hal';
}

/** Wat er nu echt klopt, voor een gesprek met deze persoon. De trein is de eerstvolgende van het spoor waar iemand heen gaat. */
export function omgevingVan(
  r: Reiziger, navigatie: RustigeNavigatie, { plekken, station, weer, vertrekken, moment, dienst, stadBij }: Nu,
): Omgeving {
  const plek = plekVan(r, navigatie);
  const basis = { moment: new Date(moment), plek, weer, houding: houdingVan(r), heeft: spullenVan(r) };
  // In de trein ligt het station achter je.
  if (plek === 'trein') return r.dienst ? { ...basis, ...dienst?.() } : basis;
  const bij = [...nabij(r.loper.plek, plekken), ...(plek === 'stad' ? stadBij?.(r.loper.plek) ?? [] : [])];
  Object.assign(basis, { bij, ...(station && { station }) });
  return r.reisdoel === 'vertrekt' ? { ...basis, ...treinVan(vertrekken, moment, r.spoor) } : basis;
}
