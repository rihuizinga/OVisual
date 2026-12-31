import type { Coordinaat } from '@/services/ov/types';
import { BIEB, SOORTNAAM, type Kaartpunt } from './kaart/punten';

/** Andere woorden waarmee je hetzelfde zoekt. */
const WOORDEN: Partial<Record<Kaartpunt['soort'], string>> = {
  pakket: 'pakketpunten pakketje pakketten pakketautomaat postpunt postkantoor',
  brievenbus: 'brievenbussen postbus',
  container: 'containers vuilnis vuilcontainer afval prullenbak ondergrondse container',
  supermarkt: 'supermarkten boodschappen',
  winkel: 'winkels',
  eten: 'eten restaurant restaurants cafe koffie lunch drinken',
  apotheek: 'apotheek drogist drogisterij',
  zorg: 'ziekenhuis huisarts tandarts',
  geld: 'bank geld pinnen',
  hotel: 'hotels slapen',
  uitje: 'museum park theater bioscoop',
  sport: 'sportschool gym fitness',
  school: 'universiteit',
  auto: 'parkeren parkeergarage garage tankstation tanken benzine laden',
};

const HOOGSTENS = 12;
const M_PER_GRAAD = 111_320;

const kaal = (tekst: string) => tekst.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Hoe ver twee plekken uit elkaar liggen, hemelsbreed. */
export const meterTussen = (a: Coordinaat, b: Coordinaat) =>
  Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)) * M_PER_GRAAD;

export interface Vondst {
  punt: Kaartpunt;
  meters: number;
}

/** Hoe goed iets past; 9 is niet. De naam telt zwaarder dan de soort, en de soort zwaarder dan een stukje van een adres. */
function rang({ id, naam, uitleg, soort }: Kaartpunt, vraag: string): number {
  if (soort === 'school' && id.startsWith('werk:') && ['school', 'scholen', 'stanislascollege'].includes(vraag)) return -2;
  if (id === BIEB.id && ['bieb', 'bibliotheek tu delft', 'tu delft library', 'tu bieb'].some((naam) => naam.startsWith(vraag))) return 0;
  if (id.startsWith('werk:') && vraag.length >= 3 && kaal(uitleg).includes(vraag)) return -1;
  const heel = kaal(naam);
  if (heel.startsWith(vraag)) return 0;
  const woorden = `${kaal(SOORTNAAM[soort])} ${WOORDEN[soort] ?? ''}`.split(' ');
  if (vraag.length > 2 && woorden.some((woord) => woord.startsWith(vraag)) || kaal(SOORTNAAM[soort]).startsWith(vraag)) return 0;
  if (heel.split(/\W+/).some((woord) => woord.startsWith(vraag))) return 1;
  if (vraag.length > 2 && heel.includes(vraag)) return 2;
  return vraag.length > 3 && kaal(uitleg).includes(vraag) ? 3 : 9;
}

/** Zoekt op naam, soort en straat. Wat even goed past, staat op afstand: het dichtstbijzijnde eerst, na de bekende plekken. */
export function zoekPunten(punten: readonly Kaartpunt[], tekst: string, vanaf: Coordinaat): Vondst[] {
  const vraag = kaal(tekst);
  if (!vraag) return [];
  return punten.map((punt) => ({ punt, meters: meterTussen(punt.plek, vanaf), rang: rang(punt, vraag) }))
    .filter((vondst) => vondst.rang < 9)
    .sort((a, b) => a.rang - b.rang || Number(b.punt.start !== null) - Number(a.punt.start !== null) || a.meters - b.meters)
    .slice(0, HOOGSTENS);
}
