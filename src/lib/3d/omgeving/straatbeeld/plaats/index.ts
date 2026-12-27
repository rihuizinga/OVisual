import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie, maakTerugprojectie } from '../../../spoor/wereld';
import type { Buitenspullen } from '../../spullen/typen';
import { leesKaart, type Kaartstuk } from '../../straat/kaart/leesKaart';
import { maakZoeker } from '../../straat/kaart/zoekGrond';
import type { Bordpaal } from '../typen';
import type { Bronbord } from './leesBord';
import { maakPalen } from './maakPalen';

/** Lijn van een weg uit het Nationaal Wegenbestand, met breedtegraad en lengtegraad. */
export interface Weglijn {
  id: number;
  lijn: readonly (readonly [lat: number, lng: number])[];
}

export interface Opzet {
  borden: readonly Bronbord[];
  wegen: readonly Weglijn[];
  /** De grond en de spullen waarmee de app de straat tekent: alleen daar staan borden. */
  grond: readonly Kaartstuk[];
  spullen: Buitenspullen;
}

/** Wat een halve paal breed in de weg zit; fietsenrekken en bakken zijn breder, maar daar staat een bord vaak vlak naast. */
const BEZET = ['boom', 'bank', 'fietsenrek', 'afvalbak', 'bloembak', 'paaltje'] as const;

/** Zes decimalen is zo'n tien centimeter; een lantaarn moet precies kloppen en heeft er zelf ook zes. */
const rond = (graden: number) => Number(graden.toFixed(6));

/** Van bron naar bestand. Dit draait één keer in `scripts/omgeving/verkeersborden.ts`, nooit in de app. */
export function maakBordpalen({ borden, wegen, grond, spullen }: Opzet, midden: Coordinaat): Bordpaal[] {
  const [naar, terug] = [maakProjectie(midden), maakTerugprojectie(midden)];
  const zoek = maakZoeker(leesKaart(grond, midden));
  const opKaart = borden.filter(({ geometry: { coordinates: [lng, lat] } }) => zoek(naar([lat!, lng!])));
  const plekken = (soort: keyof Buitenspullen): Punt[] => (spullen[soort] ?? []).map(naar);
  const begaanbaar = (plek: Punt) => ['hoog', 'laag'].includes(zoek(plek)?.peil ?? '');
  const palen = maakPalen(opKaart, naar, {
    mag: (plek) => zoek(plek)?.peil === 'hoog',
    begaanbaar,
    lantaarns: plekken('lantaarn').filter(begaanbaar),
    bezet: BEZET.flatMap(plekken),
    wegen: new Map(wegen.map(({ id, lijn }) => [id, lijn.map(naar)])),
  });
  return palen.map(({ plek, aan, borden: eraan }): Bordpaal => {
    const { lat, lng } = terug(plek);
    return [rond(lat), rond(lng), aan, eraan];
  });
}
