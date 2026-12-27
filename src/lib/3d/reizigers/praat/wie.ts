import { maakPersoon, type Leeftijd, type Omgeving, type Persoon, type Plek } from '@/lib/gesprek';
import type { Weer } from '@/services/ov/types';
import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Vertrektijd } from '../bezetting';
import { groepVan } from '../gang/gezelschap';
import type { Reiziger } from '../typen';

const LEEFTIJD: Record<Reiziger['uiterlijk']['lijf']['leeftijd'], Leeftijd> = {
  kind: 'kind', tiener: 'jong', volwassen: 'volwassen', oud: 'oud',
};
const MINUUT_MS = 60_000;

/** Zo iemand als je ziet: een koptelefoon, een stok of haast hoor je terug in het gesprek. */
export function persoonVan(r: Reiziger): Persoon {
  const { lijf: { leeftijd }, accessoires: { koptelefoon, stok } } = r.uiterlijk;
  const kenmerk = leeftijd === 'kind' ? 'metOuder' : stok ? 'stok' : undefined;
  const { afstand, ...persoon } = maakPersoon(r.wie, LEEFTIJD[leeftijd], kenmerk && { kenmerk });
  const ziet = r.haast ? 'haast' : koptelefoon && r.gezelschap === null ? 'koptelefoon' : afstand === 'rust' ? 'rust' : undefined;
  return ziet && leeftijd !== 'kind' ? { ...persoon, afstand: ziet } : persoon;
}

export function naamVan({ uiterlijk: { lijf, accessoires } }: Reiziger): string {
  if (lijf.leeftijd === 'kind') return 'Kind';
  if (accessoires.stok) return 'Reiziger met een stok';
  return accessoires.koffer ? 'Reiziger met een koffer' : 'Reiziger';
}

/** Boven op iemands hoofd; wie zit, is een stuk lager. */
export function kruin({ houding: { x, y, z }, uiterlijk: { lijf }, zit }: Reiziger): Plaats {
  return { x, y: y + lijf.lengte - zit * lijf.lengte * 0.26, z };
}

/** Wie op een trap loopt of net gaat zitten, kun je even niet aanspreken; met de hele groep niet. */
export function kanPraten(r: Reiziger, navigatie: RustigeNavigatie): boolean {
  if (r.passagier) return true;
  return groepVan(r).every(({ loper, zit, nog, rit, fase }) => {
    // In de trein: wie daar blijft, en wie is ingestapt als de trein rijdt.
    if (rit) return fase === 'is er' && (rit.wil === 'blijft' || rit.mee !== null);
    const soort = navigatie.vloerBij(loper.plek)?.soort;
    return !loper.lift && !loper.poort && (soort === 'hal' || soort === 'gang' || soort === 'perron' || soort === 'straat')
      && (zit === 0 || (zit === 1 && nog > 0));
  });
}

interface Nu {
  station?: { code: string; naam: string };
  weer: Weer | null;
  vertrekken: readonly Vertrektijd[];
  moment: number;
}

function plekVan(r: Reiziger, navigatie: RustigeNavigatie): Plek {
  if (r.passagier || r.rit) return 'trein';
  const soort = navigatie.vloerBij(r.loper.plek)?.soort;
  return soort === 'perron' ? 'perron' : soort === 'straat' ? 'buiten' : 'hal';
}

/** Wat er nu echt klopt, voor een gesprek met deze persoon. De trein is de eerstvolgende van het spoor waar iemand heen gaat. */
export function omgevingVan(r: Reiziger, navigatie: RustigeNavigatie, { station, weer, vertrekken, moment }: Nu): Omgeving {
  const plek = plekVan(r, navigatie);
  // In de trein ligt het station achter je.
  const basis = { moment: new Date(moment), plek, weer, ...(station && plek !== 'trein' && { station }) };
  if (r.reisdoel !== 'vertrekt') return basis;
  const [trein] = vertrekken
    .filter(({ spoor, verwacht }) => spoor === r.spoor && Date.parse(verwacht) > moment)
    .sort((a, b) => Date.parse(a.verwacht) - Date.parse(b.verwacht));
  if (!trein) return basis;
  const { bestemming, gepland, verwacht } = trein;
  const vertragingMin = gepland && Math.max(0, Math.round((Date.parse(verwacht) - Date.parse(gepland)) / MINUUT_MS));
  return { ...basis, ...(bestemming && { bestemming }), ...(typeof vertragingMin === 'number' && { vertragingMin }) };
}
