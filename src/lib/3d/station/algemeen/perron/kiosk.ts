import type { Voorziening } from '@/services/ov/types';
import { winkelmerk } from '../../../merken/winkels';
import type { Punt } from '../../../spoor/spoorpad';
import { PERRONKIOSK } from '../../../winkel/indeling/perronkiosk';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { maakOpen } from '../../winkels/bouwPand';
import { kolomlijn } from './kap';
import type { Kaartstrook } from './strook';

/** Een kiosk die volgens NS bij deze sporen op het perron staat. */
export interface Kioskwens {
  id: string;
  naam: string;
  sporen: readonly number[];
  /** Plek volgens de bron, in stationsmaten. */
  plek: Punt;
  tint: string;
  uren: Voorziening['uren'];
}

/** Zoveel blijft er aan elke kant vrij, tot de rand van het perron en tot alles wat er staat. */
export const NAAST_M = 2.4;
/** Voor het luik: de rij, en daarna nog ruimte tot een trap of lift. */
export const [RIJ_M, NA_DE_RIJ_M] = [4, 1.5];
/** Achter de kiosk, en rond een kolom van de kap. */
const [ACHTER_M, KOLOM_M] = [0.8, 0.5];
/** Verder dan dit van de plek van NS zetten we hem niet neer. */
const ZOEK_M = 25;
const KLANT_M = 0.9;

/** Leest "Spoor 11/12b" en "Perron 11a/12a" uit de lijst van NS; leeg voor een zaak in de hal. */
function leesSporen({ naam, omschrijving }: Voorziening): number[] {
  const lijst = /^(?:spoor|perron)\s+(\d+[a-z]?(?:\s*\/\s*\d+[a-z]?)*)/i.exec(omschrijving ?? '')?.[1];
  return naam === 'Kiosk' && lijst ? lijst.split('/').map((spoor) => parseInt(spoor, 10)) : [];
}

/** Zo'n kiosk hoort niet ook nog in de hal te staan. */
export const staatOpPerron = (voorziening: Voorziening) => leesSporen(voorziening).length > 0;

/** De kiosken die op een perron horen. Zonder plek in de lijst van NS laten we ze weg. */
export function leesKioskwensen(voorzieningen: readonly Voorziening[], naar: (plek: Punt) => Punt): Kioskwens[] {
  return voorzieningen.flatMap((voorziening) => {
    const { id, naam, plek, kleur, uren } = voorziening;
    const sporen = leesSporen(voorziening);
    if (sporen.length === 0 || !plek) return [];
    return [{ id, naam, sporen, plek: naar([plek.lat, plek.lng]), tint: winkelmerk(naam)?.vlak ?? kleur ?? '#e23218', uren }];
  });
}

type Kioskplek = { v: number; u: number; graden: 0 | 180 };

/** Alles wat vrij moet blijven rond een kiosk met het luik op `u`; `kant` is de richting waarin de rij staat. */
const ruimte = (u: number, kant: 1 | -1) => [
  u - kant * (PERRONKIOSK.diep + ACHTER_M), u + kant * (RIJ_M + NA_DE_RIJ_M),
].toSorted((a, b) => a - b) as [number, number];

/** Zoekt zo dicht mogelijk bij `bij` een plek midden op het perron. Past hij nergens, dan komt hij er niet. */
export function zoekKioskplek(strook: Kaartstrook, bij: number): Kioskplek | null {
  const { van, tot, rand, midden, vrijhouden } = strook;
  const half = PERRONKIOSK.breed / 2 + NAAST_M;
  const kolommen = kolomlijn(strook);
  const past = (u: number, kant: 1 | -1) => {
    const [a, b] = ruimte(u, kant);
    if (a < van + 2 || b > tot - 2 || kolommen.some((kolom) => kolom > a - KOLOM_M && kolom < b + KOLOM_M)) return false;
    const v = midden(u);
    for (let op = a; op <= b; op += 0.5) {
      const [links, rechts] = rand(op);
      if (v - half < links || v + half > rechts) return false;
    }
    return !vrijhouden.some((vlak) => {
      const [vs, us] = [vlak.map(([p]) => p), vlak.map(([, q]) => q)];
      return Math.min(...vs) < v + half && Math.max(...vs) > v - half && Math.min(...us) < b && Math.max(...us) > a;
    });
  };
  for (let ver = 0; ver <= ZOEK_M; ver += 0.5) {
    for (const u of [bij + ver, bij - ver]) {
      if (past(u, 1)) return { v: midden(u), u, graden: 180 };
      if (past(u, -1)) return { v: midden(u), u, graden: 0 };
    }
  }
  return null;
}

/**
 * Zet de kiosken van dit perron neer. Hier komt alleen de plek: het huisje, de spullen en de mensen maakt `winkel/station`. Geeft het
 * perron terug met de ruimte eromheen vrijgehouden, zodat er geen bank of bord in de weg komt; de kolommen van de kap ontwijkt hij.
 */
export function zetKiosken(plaats: Bouwplaats, strook: Kaartstrook, wensen: readonly Kioskwens[]): Kaartstrook {
  const vrijhouden = [...strook.vrijhouden];
  const nummers = strook.sporen.map((spoor) => (spoor ? parseInt(spoor, 10) : null));
  for (const { id, naam, sporen, plek: [bronV, bronU], tint, uren } of wensen) {
    if (bronU < strook.van || bronU > strook.tot || !sporen.every((spoor) => nummers.includes(spoor))) continue;
    const plek = zoekKioskplek({ ...strook, vrijhouden }, bronU);
    if (!plek) continue;
    const { v, u, graden } = plek;
    const kant = graden === 180 ? 1 : -1;
    const half = PERRONKIOSK.breed / 2 + NAAST_M;
    const [a, b] = ruimte(u, kant);
    vrijhouden.push(rechthoek(v - half, a, v + half, b));
    // Wijst de plek in de bron naar een ander perron, dan klopt hoogstens hoe ver langs het perron.
    const [links, rechts] = strook.rand(bronU);
    const geschat = bronV < links || bronV > rechts;
    const [x, z] = plaats.stelsel.naarWereld(v, u);
    const pand = { plek: { x, y: strook.y, z, hoek: plaats.stelsel.hoek(((graden + 180) * Math.PI) / 180) }, ...PERRONKIOSK };
    plaats.winkels.push({
      id: `winkel-${id}`, naam, geschat, tijdGeschat: uren.length === 0, open: maakOpen(uren), soort: 'perronkiosk', tint, pand,
    });
    plaats.plek({
      id: `winkel-${id}`, soort: 'winkel', v, u: u + kant * KLANT_M, y: strook.y, graden: graden + 180, naam, geschat, vloer: strook.id,
    });
    plaats.geluid('winkel', v, strook.y + 1, u, 14);
  }
  return { ...strook, vrijhouden };
}
