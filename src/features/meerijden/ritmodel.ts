import { volgensDienstregeling, type RitStop, type Ritstand } from './dienstregeling';
import { gemetenPlek, isBruikbaar, type Meting } from './meting';

const OPTREKKEN = 0.7;
const REMMEN = 1;
const MAX_SNELHEID = 45;
/** Verder achter is bijsturen ongeloofwaardig; dan springt de trein vooruit. Achteruit springt hij nooit: dan wacht hij. */
const SPRONG_M = 1500;
const BIJSTUREN_S = 12;
/** Zo dichtbij staat de trein op de stopplek van het beginstation. */
const BIJ_BEGIN_M = 5;

/** Zet de trein een stukje verder: vloeiend, nooit achteruit en nooit voorbij het eindpunt. `vertraging` geldt zolang er geen meting is. */
export function volgendeStand(
  stand: Ritstand | null, stops: readonly RitStop[], meting: Meting | null, nu: number, dt: number, vertraging = 0,
): Ritstand {
  const doel = doelPlek(stops, meting, nu, vertraging);
  // Alleen een trein die nog moet komen, mag voor het beginstation staan.
  const begin = Math.min(stops[0]!.langs, Math.max(0, doel.langs), stand?.langs ?? Infinity);
  // Voor vertrek is het beginstation de grens, daarna het eindpunt. Is de trein al weg en schuift de tijd op, dan wacht hij onderweg.
  const magNogNiet = nu < stops[0]!.tijd && (!stand || stand.langs <= stops[0]!.langs + BIJ_BEGIN_M);
  const grens = magNogNiet ? stops[0]!.langs : stops.at(-1)!.langs;
  const binnen = (langs: number) => Math.max(begin, Math.min(grens, langs));
  const fout = stand ? binnen(doel.langs) - stand.langs : Infinity;
  if (!stand || fout > SPRONG_M) return { langs: binnen(doel.langs), snelheid: doel.snelheid };
  let gewenst = Math.max(0, Math.min(MAX_SNELHEID, doel.snelheid + fout / BIJSTUREN_S));
  // Rem op tijd voor de grens, en voor een plek waar de trein stilstaat.
  const ruimte = doel.snelheid < 0.1 ? fout : grens - stand.langs;
  gewenst = Math.min(gewenst, Math.sqrt(2 * REMMEN * Math.max(0, ruimte)));
  const snelheid = Math.max(stand.snelheid - REMMEN * dt, Math.min(stand.snelheid + OPTREKKEN * dt, gewenst));
  return { langs: binnen(stand.langs + Math.max(0, snelheid) * dt), snelheid: Math.max(0, snelheid) };
}

/** Een trein die nog voor het begin van de lijn is, wacht daar tot hij er echt is. */
const opDeLijn = (plek: Ritstand): Ritstand => (plek.langs < 0 ? { langs: 0, snelheid: 0 } : plek);

/** Waar de trein nu ongeveer hoort te zijn. Voor de vertrektijd is dat nooit voorbij het beginstation. */
function doelPlek(stops: readonly RitStop[], meting: Meting | null, nu: number, vertraging: number): Ritstand {
  const [begin] = stops as [RitStop];
  const gemeten = isBruikbaar(meting, nu) ? opDeLijn(gemetenPlek(stops, meting, nu)) : null;
  if (nu < begin.tijd) return gemeten && gemeten.langs < begin.langs ? gemeten : { langs: begin.langs, snelheid: 0 };
  if (gemeten) return gemeten;
  const langs = volgensDienstregeling(stops, nu - vertraging);
  return { langs, snelheid: volgensDienstregeling(stops, nu - vertraging + 1000) - langs };
}

export interface Ritinfo {
  kmPerUur: number;
  /** Null na aankomst op het eindpunt. */
  volgende: { naam: string; km: number; tijd: number } | null;
  /** Station waar de trein nu stilstaat. */
  station: string | null;
  /** Zolang de rit nog niet begonnen is: over hoeveel minuten hij vertrekt, en of de trein nog moet komen. */
  vertrek: { naam: string; tijd: number; minuten: number; komtNog: boolean } | null;
}

export function ritinfo({ langs, snelheid }: Ritstand, stops: readonly RitStop[], nu: number): Ritinfo {
  const [begin] = stops as [RitStop];
  const komtNog = langs < begin.langs - BIJ_BEGIN_M;
  const vertrokken = langs > begin.langs + BIJ_BEGIN_M || (nu >= begin.tijd && snelheid >= 0.5 && !komtNog);
  const minuten = Math.max(0, Math.ceil((begin.tijd - nu) / 60_000));
  const staatStil = snelheid < 0.5;
  const station = staatStil ? stops.find((stop) => Math.abs(stop.langs - langs) < 60) : undefined;
  // Voor vertrek is de volgende stop al die na het beginstation.
  const volgende = stops.find((stop) => stop !== station && stop !== (vertrokken ? null : begin) && stop.langs > langs + 5);
  return {
    kmPerUur: Math.round(snelheid * 3.6),
    station: station?.naam ?? null,
    vertrek: vertrokken ? null : { naam: begin.naam, tijd: begin.tijd, minuten, komtNog },
    volgende: volgende ? { naam: volgende.naam, km: (volgende.langs - langs) / 1000, tijd: volgende.tijd } : null,
  };
}
